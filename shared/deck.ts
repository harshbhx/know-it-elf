import deckJson from "../data/deck.json" with { type: "json" };
import { rngFor, shuffle, pick } from "./rng.ts";
import type { Card, Currency, DeckItem, Ranking, Region, Slot, Tier } from "./types.ts";

interface DeckFile {
  version: string;
  tiers: Record<Currency, Record<"1" | "2" | "3", number>>;
  items: DeckItem[];
  solo: {
    boards: string[][];
    nani: { name: string; line: string; ranking: Ranking };
  };
}

export const DECK = deckJson as unknown as DeckFile;
export const DECK_VERSION = DECK.version;

const byId = new Map<string, DeckItem>(DECK.items.map((item) => [item.id, item]));

export function getItem(id: string): DeckItem | undefined {
  return byId.get(id);
}

export function toCard(item: DeckItem): Card {
  return { id: item.id, name: item.name, slot: item.slot, icon: item.icon, tags: item.tags };
}

/** Two practical cards, then one of every other kind: 8 cards per board. */
export const SLOT_MIX: readonly Slot[] = [
  "practical",
  "practical",
  "experience",
  "treat",
  "cozy",
  "voucher",
  "wildcard",
  "safe",
];

export function bandAmount(currency: Currency, tier: Tier): number {
  return DECK.tiers[currency][String(tier) as "1" | "2" | "3"];
}

export function formatMoney(currency: Currency, amount: number): string {
  if (currency === "INR") return `₹${amount.toLocaleString("en-IN")}`;
  return `$${amount.toLocaleString("en-US")}`;
}

export function bandLabel(currency: Currency, tier: Tier): string {
  return `Around ${formatMoney(currency, bandAmount(currency, tier))}`;
}

export function currencyForCountry(code: string | undefined): { currency: Currency; region: Region } {
  return code?.toUpperCase() === "IN" ? { currency: "INR", region: "IN" } : { currency: "USD", region: "global" };
}

export function candidates(slot: Slot, tier: Tier, region: Region): DeckItem[] {
  return DECK.items.filter((item) => item.slot === slot && item.tiers.includes(tier) && item.region.includes(region));
}

export interface BoardOptions {
  seed: number;
  turnIndex: number;
  tier: Tier;
  region: Region;
  /** `sub` values used on recent boards; avoided when possible. */
  avoidSubs?: readonly string[];
}

/** Builds an 8-card board from the curated deck. Deterministic for a seed and turn. */
export function buildBoard(options: BoardOptions): Card[] {
  const rand = rngFor(options.seed, "board", options.turnIndex);
  const avoid = new Set(options.avoidSubs ?? []);
  const chosen: DeckItem[] = [];
  const chosenIds = new Set<string>();
  const chosenSubs = new Set<string>();

  for (const slot of SLOT_MIX) {
    const pool = candidates(slot, options.tier, options.region).filter(
      (item) => !chosenIds.has(item.id) && !chosenSubs.has(item.sub),
    );
    const fresh = pool.filter((item) => !avoid.has(item.sub));
    const source = fresh.length > 0 ? fresh : pool;
    let item: DeckItem | undefined = source.length > 0 ? pick(source, rand) : undefined;
    if (!item) {
      // Should never happen with the shipped deck (scripts/check-deck.ts), but never return a short board.
      const anyPool = DECK.items.filter(
        (candidate) => candidate.region.includes(options.region) && !chosenIds.has(candidate.id),
      );
      item = pick(anyPool, rand);
    }
    chosen.push(item);
    chosenIds.add(item.id);
    chosenSubs.add(item.sub);
  }
  return shuffle(chosen, rand).map(toCard);
}

/** The three fixed boards of the solo game ("Teach the elf"). */
export function soloBoard(index: number): Card[] {
  const ids = DECK.solo.boards[index];
  if (!ids) throw new Error(`No solo board ${index}`);
  return ids.map((id) => {
    const item = byId.get(id);
    if (!item) throw new Error(`Solo board ${index} uses unknown item ${id}`);
    return toCard(item);
  });
}

export const NANI = DECK.solo.nani;
