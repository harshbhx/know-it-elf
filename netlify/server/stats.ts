// Global counters for /how, kept in Blobs and cached in memory.
import { keys, kv } from "./store.ts";

export interface GlobalStats {
  games: number;
  soloGames: number;
  humanTurnsWon: number;
  elfTurnsWon: number;
  restartsSurvived: number;
  drills: number;
  wishCards: number;
  updatedAt: number;
}

const empty = (): GlobalStats => ({
  games: 0,
  soloGames: 0,
  humanTurnsWon: 0,
  elfTurnsWon: 0,
  restartsSurvived: 0,
  drills: 0,
  wishCards: 0,
  updatedAt: 0,
});

let cache: GlobalStats | undefined;
let loading: Promise<GlobalStats> | undefined;
let pending: Partial<GlobalStats> = {};
let flushTimer: ReturnType<typeof setTimeout> | undefined;

async function load(): Promise<GlobalStats> {
  if (cache) return cache;
  loading ??= kv()
    .getJSON<GlobalStats>(keys.stats())
    .then((stored) => (cache = { ...empty(), ...(stored ?? {}) }))
    .catch(() => (cache = empty()));
  return loading;
}

export async function getStats(): Promise<GlobalStats> {
  const base = await load();
  const merged = { ...base };
  for (const [key, value] of Object.entries(pending)) {
    (merged as Record<string, number>)[key] = ((merged as Record<string, number>)[key] ?? 0) + (value as number);
  }
  return merged;
}

/** Adds to the counters; written to Blobs a few seconds later (and on shutdown). */
export function bump(delta: Partial<Omit<GlobalStats, "updatedAt">>): void {
  for (const [key, value] of Object.entries(delta)) {
    (pending as Record<string, number>)[key] = ((pending as Record<string, number>)[key] ?? 0) + (value ?? 0);
  }
  flushTimer ??= setTimeout(() => {
    flushTimer = undefined;
    void flushStats();
  }, 5_000);
}

export async function flushStats(): Promise<void> {
  if (Object.keys(pending).length === 0) return;
  const delta = pending;
  pending = {};
  try {
    // Re-read so a fresh instance never overwrites newer numbers with stale ones.
    const stored = (await kv().getJSON<GlobalStats>(keys.stats())) ?? empty();
    const next: GlobalStats = { ...empty(), ...stored };
    for (const [key, value] of Object.entries(delta)) {
      (next as unknown as Record<string, number>)[key] = ((next as unknown as Record<string, number>)[key] ?? 0) + (value as number);
    }
    next.updatedAt = Date.now();
    await kv().setJSON(keys.stats(), next);
    cache = next;
  } catch (error) {
    console.error("[stats] flush failed", error);
    // Put the numbers back so they're not lost.
    for (const [key, value] of Object.entries(delta)) {
      (pending as Record<string, number>)[key] = ((pending as Record<string, number>)[key] ?? 0) + (value as number);
    }
  }
}
