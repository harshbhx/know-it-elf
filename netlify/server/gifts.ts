// What giftees actually want, learned from every reveal: for each gift, how
// often it was on a board, how often the giftee ranked it 1st or in their top
// three, and how often it was the coal. Kept in Netlify Blobs next to the
// global stats, cached in memory and written a few seconds after a change.
import type { RoomState } from "../../shared/types.ts";
import { getItem } from "../../shared/deck.ts";
import { keys, kv } from "./store.ts";

export interface GiftTally {
  shown: number;
  first: number;
  top3: number;
  coal: number;
}
type Tallies = Record<string, GiftTally>;

export interface MostWanted {
  /** Boards whose ranking was revealed (by a person, not Nani). */
  boards: number;
  wanted: { id: string; name: string; slot: string; shown: number; first: number; top3: number }[];
  coal: { id: string; name: string; slot: string; shown: number; coal: number }[];
}

const zero = (): GiftTally => ({ shown: 0, first: 0, top3: 0, coal: 0 });
const BOARDS = "__boards";

let cache: Tallies | undefined;
let loading: Promise<Tallies> | undefined;
let pending: Tallies = {};
let flushTimer: ReturnType<typeof setTimeout> | undefined;

async function load(): Promise<Tallies> {
  if (cache) return cache;
  loading ??= kv()
    .getJSON<Tallies>(keys.gifts())
    .then((stored) => (cache = stored ?? {}))
    .catch(() => (cache = {}));
  return loading;
}

function add(into: Tallies, id: string, delta: Partial<GiftTally>): void {
  const row = (into[id] ??= zero());
  row.shown += delta.shown ?? 0;
  row.first += delta.first ?? 0;
  row.top3 += delta.top3 ?? 0;
  row.coal += delta.coal ?? 0;
}

function merge(base: Tallies, delta: Tallies): Tallies {
  const out: Tallies = {};
  for (const [id, row] of Object.entries(base)) out[id] = { ...row };
  for (const [id, row] of Object.entries(delta)) add(out, id, row);
  return out;
}

/**
 * Counts the current turn once its ranking is revealed. The turn number is
 * stored in the room (which is snapshotted), so a restart mid-reveal never
 * counts the same board twice. Nani's ranking is scripted, so it's skipped.
 */
export function tallyRevealedTurn(state: RoomState): boolean {
  const turn = state.turns[state.turnIndex];
  if (!turn?.ranking || !turn.steps) return false;
  if ((state.talliedThrough ?? 0) > state.turnIndex) return false;
  state.talliedThrough = state.turnIndex + 1;
  const giftee = state.seats.find((s) => s.id === turn.gifteeId);
  if (!giftee || giftee.kind !== "human") return false;
  const { first, second, third, coal } = turn.ranking;
  for (const card of turn.board) add(pending, card.id, { shown: 1 });
  add(pending, first, { first: 1, top3: 1 });
  add(pending, second, { top3: 1 });
  add(pending, third, { top3: 1 });
  if (coal) add(pending, coal, { coal: 1 });
  add(pending, BOARDS, { shown: 1 });
  flushTimer ??= setTimeout(() => {
    flushTimer = undefined;
    void flushGifts();
  }, 5_000);
  flushTimer.unref?.();
  return true;
}

export async function flushGifts(): Promise<void> {
  if (Object.keys(pending).length === 0) return;
  const delta = pending;
  pending = {};
  try {
    // Re-read so a fresh instance never overwrites newer counts with stale ones.
    const stored = (await kv().getJSON<Tallies>(keys.gifts())) ?? {};
    const next = merge(stored, delta);
    await kv().setJSON(keys.gifts(), next);
    cache = next;
  } catch (error) {
    console.error("[gifts] flush failed", error);
    pending = merge(pending, delta);
  }
}

/**
 * The gifts giftees want most and least. A smoothed rate keeps a gift that
 * was ranked 1st once out of one board from topping the list.
 */
export async function mostWanted(limit = 6): Promise<MostWanted> {
  const all = merge(await load(), pending);
  const boards = all[BOARDS]?.shown ?? 0;
  const rows = Object.entries(all)
    .filter(([id, row]) => id !== BOARDS && row.shown > 0)
    .map(([id, row]) => ({ id, row, item: getItem(id) }))
    .filter((r) => r.item);
  const wantScore = (r: GiftTally) => (r.first * 3 + r.top3 + 1) / (r.shown * 3 + 6);
  const coalScore = (r: GiftTally) => (r.coal + 0.5) / (r.shown + 4);
  const wanted = rows
    .filter((r) => r.row.top3 > 0)
    .sort((a, b) => wantScore(b.row) - wantScore(a.row) || b.row.first - a.row.first)
    .slice(0, limit)
    .map((r) => ({ id: r.id, name: r.item!.name, slot: r.item!.slot, shown: r.row.shown, first: r.row.first, top3: r.row.top3 }));
  const coal = rows
    .filter((r) => r.row.coal > 0)
    .sort((a, b) => coalScore(b.row) - coalScore(a.row))
    .slice(0, 3)
    .map((r) => ({ id: r.id, name: r.item!.name, slot: r.item!.slot, shown: r.row.shown, coal: r.row.coal }));
  return { boards, wanted, coal };
}

/** Test hook. */
export function resetGiftsForTests(): void {
  cache = undefined;
  loading = undefined;
  pending = {};
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = undefined;
}
