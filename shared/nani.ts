import type { Ranking } from "./types.ts";

// Nani's answer for the last solo board. It lives here, not in data/deck.json,
// because the browser bundles the deck: only the engine (which runs on the
// server) imports this file, so the answer never reaches a player's DevTools.
export const NANI_RANKING: Ranking = { first: "e09", second: "s02", third: "t10", coal: "p03" };
