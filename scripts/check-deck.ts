// Checks data/deck.json and prints how well it covers every kind of gift,
// budget and region. Run it after editing the deck:
//   npm run check:deck
// Exits with 1 if something would break a board, the solo game or the icons.
import { readFileSync } from "node:fs";
import { DECK, candidates, formatMoney, bandAmount, soloBoard } from "../shared/deck.ts";
import { NANI_RANKING } from "../shared/nani.ts";
import { isBlocked } from "../shared/names.ts";
import { SLOTS, type Region, type Tier } from "../shared/types.ts";

const problems: string[] = [];
const regions: Region[] = ["IN", "global"];
const tiers: Tier[] = [1, 2, 3];
const ID_PREFIX: Record<string, string> = {
  practical: "p",
  experience: "e",
  treat: "t",
  cozy: "c",
  voucher: "v",
  wildcard: "w",
  safe: "s",
};

// Items: unique ids, matching prefixes, sane names.
const seen = new Set<string>();
for (const item of DECK.items) {
  if (seen.has(item.id)) problems.push(`Duplicate id ${item.id}`);
  seen.add(item.id);
  if (!item.id.startsWith(ID_PREFIX[item.slot] ?? "?")) problems.push(`${item.id} is a ${item.slot} but its id doesn't start with "${ID_PREFIX[item.slot]}"`);
  if (item.name.length > 32) problems.push(`${item.id} "${item.name}" is longer than 32 characters`);
  if (isBlocked(item.name)) problems.push(`${item.id} "${item.name}" trips the word filter`);
  if (item.tiers.length === 0 || item.region.length === 0) problems.push(`${item.id} has no tiers or regions`);
}

// Coverage: a board needs 2 practical cards and 1 of everything else, so we
// want at least 4 practical and 2 of every other kind for variety.
const header = ["kind".padEnd(11), ...regions.flatMap((r) => tiers.map((t) => `${r === "IN" ? "IN" : "GL"}·${formatMoney(r === "IN" ? "INR" : "USD", bandAmount(r === "IN" ? "INR" : "USD", t))}`.padStart(9)))];
console.log(header.join(" "));
for (const slot of SLOTS) {
  const need = slot === "practical" ? 4 : 2;
  const cells = regions.flatMap((region) =>
    tiers.map((tier) => {
      const count = candidates(slot, tier, region).length;
      if (count < need) problems.push(`Only ${count} ${slot} gifts for tier ${tier} in ${region} (need ${need})`);
      return `${count < need ? "!" : " "}${count}`.padStart(9);
    }),
  );
  console.log([slot.padEnd(11), ...cells].join(" "));
}

// Icons: the generated map must know every icon the deck uses.
const generated = readFileSync(new URL("../src/lib/icons.generated.tsx", import.meta.url), "utf8");
for (const icon of new Set(DECK.items.map((item) => item.icon))) {
  if (!new RegExp(`^  ${icon},$`, "m").test(generated)) {
    problems.push(`Icon ${icon} is missing from src/lib/icons.generated.tsx (run: npx tsx scripts/gen-icons.ts)`);
  }
}

// Solo: three boards that work everywhere, and a Nani ranking that fits board 3.
for (let i = 0; i < DECK.solo.boards.length; i++) {
  try {
    const board = soloBoard(i);
    const ids = board.map((card) => card.id);
    if (new Set(ids).size !== 8) problems.push(`Solo board ${i + 1} doesn't have 8 different gifts`);
    for (const id of ids) {
      const item = DECK.items.find((x) => x.id === id)!;
      if (!(item.region.includes("IN") && item.region.includes("global"))) problems.push(`Solo board ${i + 1} uses ${id}, which isn't in both regions`);
    }
  } catch (error) {
    problems.push((error as Error).message);
  }
}
const naniBoard = DECK.solo.boards[2] ?? [];
for (const id of [NANI_RANKING.first, NANI_RANKING.second, NANI_RANKING.third, NANI_RANKING.coal]) {
  if (id && !naniBoard.includes(id)) problems.push(`Nani's ranking uses ${id}, which isn't on solo board 3`);
}

console.log(`\n${DECK.items.length} gifts, deck version ${DECK.version}.`);
if (problems.length > 0) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log("The deck looks good.");
