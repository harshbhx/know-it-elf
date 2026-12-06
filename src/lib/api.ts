import type { WishCard } from "../../shared/types.ts";

export interface Boot {
  currency: "INR" | "USD";
  region: "IN" | "global";
  tier: number;
  bandLabel: string;
  country: string | null;
  ai: string;
  deckVersion: string;
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // keep the default
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  boot: () => fetch("/api/boot").then((r) => json<Boot>(r)),
  createRoom: () => fetch("/api/rooms", { method: "POST" }).then((r) => json<{ code: string; hostToken: string }>(r)),
  stats: () => fetch("/api/stats", { cache: "no-store" }).then((r) => json<Stats>(r)),
  mostWanted: () => fetch("/api/gifts").then((r) => json<MostWanted>(r)),
  card: async (token: string): Promise<WishCard | undefined> => {
    const res = await fetch(`/api/card/${token}`, { cache: "no-store" });
    if (res.status === 404) return undefined;
    return json<WishCard>(res);
  },
  /** "ok", "not-owner" (this device didn't make the card) or "failed". */
  deleteCard: async (token: string, key: string | undefined): Promise<"ok" | "not-owner" | "failed"> => {
    try {
      const res = await fetch(`/api/card/${token}`, { method: "DELETE", headers: key ? { "X-Card-Key": key } : {} });
      return res.ok ? "ok" : res.status === 403 ? "not-owner" : "failed";
    } catch {
      return "failed";
    }
  },
};

export interface MostWanted {
  boards: number;
  wanted: { id: string; name: string; slot: string; shown: number; first: number; top3: number }[];
  coal: { id: string; name: string; slot: string; shown: number; coal: number }[];
}

export interface Stats {
  instance: string;
  uptimeMs: number;
  startedAt: number;
  replacedWithinMs: number;
  rooms: number;
  partyRooms: number;
  soloRooms: number;
  sockets: number;
  lastSnapshotAt: number | null;
  roomsRestoredHere: number;
  drillsHere: number;
  store: string;
  ai: { mode: string; calls: number; ok: number; failed: number; lastLatencyMs: number };
  global: {
    games: number;
    soloGames: number;
    humanTurnsWon: number;
    elfTurnsWon: number;
    restartsSurvived: number;
    drills: number;
    wishCards: number;
  };
  serverNow: number;
}
