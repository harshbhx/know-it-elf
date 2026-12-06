// Tinsel's brain. In production it reaches Gemini through Netlify AI Gateway
// (Netlify injects GEMINI_API_KEY and GOOGLE_GEMINI_BASE_URL, so there is no key
// to manage). Every call is optional: a timeout, a circuit breaker and a kill
// switch fall back to the heuristic elf, and the game never waits on the AI.
// A per-minute and a per-day limit keep a flood of games from running up the
// AI Gateway bill: past them, Tinsel plays on the heuristic until the next day.
// One network can only spend a share of the day's calls, so a single bot can't
// use them all up and leave everyone else with the heuristic.
import type { GoogleGenAI } from "@google/genai";
import { isBlocked } from "../../shared/names.ts";
import type { Card } from "../../shared/types.ts";

export type AiMode = "gateway" | "direct" | "off" | "napping" | "resting";

const MODEL = process.env.TINSEL_MODEL ?? "gemini-3.5-flash-lite";
const FALLBACK_MODEL = process.env.TINSEL_FALLBACK_MODEL ?? "gemini-3.1-flash-lite";
const TIMEOUT_MS = Number(process.env.TINSEL_TIMEOUT_MS ?? 4_000);
const MAX_CALLS_PER_MINUTE = 60;
function limitFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw === undefined || raw.trim() === "" ? Number.NaN : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** Calls per UTC day (TINSEL_DAILY_CALLS). About 300 parties' worth; each call costs a fraction of a cent. */
const dailyLimit = () => limitFromEnv("TINSEL_DAILY_CALLS", 3_000);
/** Calls per UTC day from rooms one network opened (TINSEL_NETWORK_DAILY_CALLS): a tenth of the day. */
const networkDailyLimit = () => limitFromEnv("TINSEL_NETWORK_DAILY_CALLS", 300);

function configuredMode(): Exclude<AiMode, "napping" | "resting"> {
  if (process.env.AI_KILL === "1") return "off";
  // Our own key (local development only) is named so it can never shadow the Gateway's.
  if (process.env.KIE_GEMINI_KEY) return "direct";
  if (process.env.GEMINI_API_KEY) return "gateway";
  return "off";
}

let client: GoogleGenAI | undefined;
async function getClient(): Promise<GoogleGenAI> {
  if (client) return client;
  const { GoogleGenAI } = await import("@google/genai");
  client =
    configuredMode() === "direct"
      ? new GoogleGenAI({
          apiKey: process.env.KIE_GEMINI_KEY!,
          httpOptions: { baseUrl: "https://generativelanguage.googleapis.com" },
        })
      : new GoogleGenAI({});
  return client;
}

// ── Circuit breaker and rate limit ──────────────────────────────────────
const errors: number[] = [];
let napUntil = 0;
const calls: number[] = [];
let today = "";
let callsToday = 0;
const callsByNetwork = new Map<string, number>();
export const aiStats = { calls: 0, ok: 0, failed: 0, lastError: "", lastLatencyMs: 0 };

const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

function rollDay(now: number): void {
  const day = utcDay(now);
  if (day !== today) {
    today = day;
    callsToday = 0;
    callsByNetwork.clear();
  }
}

export function aiMode(now = Date.now()): AiMode {
  const mode = configuredMode();
  if (mode === "off") return mode;
  if (now < napUntil) return "napping";
  rollDay(now);
  if (callsToday >= dailyLimit()) return "resting";
  return mode;
}

function recordError(message: string, now: number): void {
  aiStats.failed += 1;
  aiStats.lastError = message.slice(0, 160);
  errors.push(now);
  while (errors.length && now - errors[0]! > 60_000) errors.shift();
  if (errors.length >= 3) {
    napUntil = now + 10 * 60_000;
    errors.length = 0;
    console.warn("[ai] 3 errors in a minute: Tinsel naps for 10 minutes");
  }
}

/**
 * Whether Tinsel may call the model now. `network` is the network that opened
 * the room (see networkKey in limits.ts); rooms without one only count against
 * the server-wide limits.
 */
export function allowCall(now: number, network?: string): boolean {
  rollDay(now);
  if (callsToday >= dailyLimit()) return false;
  if (network && (callsByNetwork.get(network) ?? 0) >= networkDailyLimit()) return false;
  while (calls.length && now - calls[0]! > 60_000) calls.shift();
  if (calls.length >= MAX_CALLS_PER_MINUTE) return false;
  calls.push(now);
  callsToday += 1;
  if (network) callsByNetwork.set(network, (callsByNetwork.get(network) ?? 0) + 1);
  return true;
}

export function resetAiLimitsForTests(): void {
  calls.length = 0;
  errors.length = 0;
  napUntil = 0;
  today = "";
  callsToday = 0;
  callsByNetwork.clear();
}

async function generate(prompt: string, system: string, schema: object, maxOutputTokens: number, network?: string): Promise<unknown> {
  const now = Date.now();
  const mode = aiMode(now);
  if (mode === "off" || mode === "napping" || mode === "resting" || !allowCall(now, network)) return undefined;
  aiStats.calls += 1;
  const started = Date.now();
  const ai = await getClient();
  const attempt = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        temperature: 0.4,
        maxOutputTokens,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });
    return JSON.parse(response.text ?? "null") as unknown;
  };
  try {
    let result: unknown;
    try {
      result = await attempt(MODEL);
    } catch (error) {
      if (/not found|404|unsupported model|invalid model/i.test(String((error as Error)?.message))) {
        result = await attempt(FALLBACK_MODEL);
      } else {
        throw error;
      }
    }
    aiStats.ok += 1;
    aiStats.lastLatencyMs = Date.now() - started;
    return result;
  } catch (error) {
    recordError(String((error as Error)?.message ?? error), Date.now());
    return undefined;
  }
}

const TINSEL_SYSTEM = [
  "You are Tinsel, a cheeky but kind elf in a family-friendly holiday party game.",
  "You guess which gifts one person would most like to receive, from a board of 8 cards.",
  "Research says recipients value long-term usefulness more than givers expect, so lean practical unless the notes say otherwise.",
  "Use only the notes and the board. Never invent facts about the person. Never use names.",
  "Return JSON only.",
].join(" ");

const RANK_SCHEMA = {
  type: "object",
  properties: {
    ranking: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3, description: "Card ids, most wanted first" },
    read: { type: "string", description: "One playful first-person sentence (max 90 characters) explaining the top pick" },
  },
  required: ["ranking", "read"],
};

export interface TinselInput {
  board: Card[];
  notes: string[];
  line?: string;
  who: string;
  /** The network that opened the room, for its share of the day's calls. */
  network?: string;
}

/** Tinsel's top three for this giftee, or undefined (caller falls back to the heuristic). */
export async function tinselRank(input: TinselInput): Promise<{ ranking: string[]; read: string } | undefined> {
  const prompt = JSON.stringify({
    task: `Rank the 3 gifts ${input.who} would most want.`,
    board: input.board.map((card) => ({ id: card.id, gift: card.name, kind: card.slot, tags: card.tags })),
    notes: input.notes.length ? input.notes : ["(no notes yet)"],
    this_month: input.line ?? null,
  });
  const out = (await generate(prompt, TINSEL_SYSTEM, RANK_SCHEMA, 220, input.network)) as { ranking?: unknown; read?: unknown } | undefined;
  if (!out || !Array.isArray(out.ranking)) return undefined;
  const read = typeof out.read === "string" ? out.read.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  return {
    ranking: out.ranking.filter((id): id is string => typeof id === "string"),
    read: read && !isBlocked(read) ? read : "I trusted my notebook on this one.",
  };
}

const CARD_SCHEMA = {
  type: "object",
  properties: { read: { type: "string", description: "One warm, playful sentence, max 140 characters" } },
  required: ["read"],
};

/** One line for a Wish Card ("the elf's read on you"). */
export async function cardRead(input: { notes: string[]; wants: string[]; nopes: string[]; network?: string }): Promise<string | undefined> {
  const prompt = JSON.stringify({
    task: "Sum up this person's gift taste in one warm, playful sentence for their wish list. Second person ('you'). No names.",
    wants: input.wants,
    nopes: input.nopes,
    notes: input.notes,
  });
  const out = (await generate(prompt, TINSEL_SYSTEM, CARD_SCHEMA, 120, input.network)) as { read?: unknown } | undefined;
  if (!out || typeof out.read !== "string") return undefined;
  const read = out.read.replace(/\s+/g, " ").trim().slice(0, 140);
  return read && !isBlocked(read) ? read : undefined;
}
