import { describe, expect, it } from "vitest";
import * as Lucide from "lucide-react";
import { DECK, SLOT_MIX, buildBoard, candidates, soloBoard, bandLabel } from "../shared/deck.ts";
import { NANI_RANKING } from "../shared/nani.ts";
import { SLOTS, type Region, type Tier } from "../shared/types.ts";

const BRANDS = /amazon|flipkart|netflix|spotify|starbucks|apple|samsung|nike|adidas|polaroid|kindle|ikea|lego|zomato|swiggy|myntra|uber|airbnb/i;
const BLOCKED = /alcohol|beer|wine|whisk|vodka|rum\b|cigar|tobacco|vape|gun|knife|weapon|diet|weight loss|slimming|lingerie|adult|condom|chicken|mutton|beef|pork|fish|meat|prayer|idol|bible|quran|gita/i;

describe("deck", () => {
  it("has unique ids, short brand-free names and valid fields", () => {
    const ids = new Set<string>();
    for (const item of DECK.items) {
      expect(ids.has(item.id), item.id).toBe(false);
      ids.add(item.id);
      expect(item.name.length, item.name).toBeLessThanOrEqual(32);
      expect(item.name).not.toMatch(BRANDS);
      expect(item.name).not.toMatch(BLOCKED);
      expect(SLOTS).toContain(item.slot);
      expect(item.tiers.length).toBeGreaterThan(0);
      expect(item.region.length).toBeGreaterThan(0);
    }
    expect(DECK.items.length).toBeGreaterThanOrEqual(100);
  });

  it("uses only icons that exist in Lucide", () => {
    const names = new Set(Object.keys(Lucide));
    for (const item of DECK.items) expect(names.has(item.icon), `${item.id} → ${item.icon}`).toBe(true);
  });

  it("has enough items for every slot, tier and region", () => {
    for (const region of ["IN", "global"] as Region[]) {
      for (const tier of [1, 2, 3] as Tier[]) {
        for (const slot of SLOTS) {
          const need = slot === "practical" ? 4 : 2;
          expect(candidates(slot, tier, region).length, `${slot}/${tier}/${region}`).toBeGreaterThanOrEqual(need);
        }
      }
    }
  });

  it("builds valid 8-card boards for 3,000 seeds", () => {
    for (let seed = 0; seed < 500; seed++) {
      for (const region of ["IN", "global"] as Region[]) {
        for (const tier of [1, 2, 3] as Tier[]) {
          const board = buildBoard({ seed, turnIndex: seed % 9, tier, region });
          expect(board).toHaveLength(8);
          expect(new Set(board.map((c) => c.id)).size).toBe(8);
          const slots = board.map((c) => c.slot).sort();
          expect(slots).toEqual([...SLOT_MIX].sort());
          for (const card of board) {
            const item = DECK.items.find((i) => i.id === card.id)!;
            expect(item.tiers).toContain(tier);
            expect(item.region).toContain(region);
          }
        }
      }
    }
  });

  it("is deterministic per seed and turn", () => {
    const a = buildBoard({ seed: 9, turnIndex: 2, tier: 2, region: "IN" });
    const b = buildBoard({ seed: 9, turnIndex: 2, tier: 2, region: "IN" });
    expect(a).toEqual(b);
  });

  it("has three valid solo boards and a consistent Nani", () => {
    for (let i = 0; i < 3; i++) {
      const board = soloBoard(i);
      expect(board).toHaveLength(8);
      expect(board.map((c) => c.slot).sort()).toEqual([...SLOT_MIX].sort());
      for (const card of board) {
        const item = DECK.items.find((x) => x.id === card.id)!;
        expect(item.region).toEqual(["IN", "global"]);
      }
    }
    const nani = soloBoard(2).map((c) => c.id);
    const r = NANI_RANKING;
    for (const id of [r.first, r.second, r.third, r.coal!]) expect(nani).toContain(id);
  });

  it("labels budget bands", () => {
    expect(bandLabel("INR", 2)).toBe("Around ₹1,500");
    expect(bandLabel("USD", 3)).toBe("Around $100");
  });
});
