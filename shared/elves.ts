// The three elves. Tinsel can use the AI (server side, see netlify/server/ai.ts);
// everything here is the deterministic fallback and the shared notebook logic.
import { rngFor, pick } from "./rng.ts";
import type { Archetype, Card, NotebookEntry, Ranking, Slot } from "./types.ts";

/**
 * Recipients value long-term usefulness more than givers expect
 * (Galak, Givi & Williams 2016), so the elves' prior leans practical.
 */
export const PRIOR: Record<Slot, number> = {
  practical: 3,
  voucher: 2.4,
  safe: 2,
  treat: 1.6,
  cozy: 1.4,
  experience: 1.2,
  wildcard: 0.6,
};

export const SLOT_LABEL: Record<Slot, string> = {
  practical: "practical",
  experience: "experiences",
  treat: "treats",
  cozy: "cosy things",
  voucher: "vouchers",
  wildcard: "wildcards",
  safe: "classics",
};

const KEYWORDS: Record<string, string[]> = {
  fitness: ["run", "running", "runner", "marathon", "gym", "workout", "yoga", "cycling", "cycle", "fitness", "swim", "swimming", "sport", "cricket", "football"],
  outdoors: ["outdoors", "nature", "walk", "walking", "walks", "garden", "gardening", "beach", "mountain", "mountains", "hike", "hiking", "trek", "trekking", "camping"],
  music: ["music", "guitar", "sing", "singing", "concert", "band", "piano", "playlist", "song", "songs", "dj"],
  tech: ["code", "coding", "gadget", "gadgets", "tech", "laptop", "phone", "ai", "startup", "hackathon", "building", "developer", "programming"],
  reading: ["read", "reading", "books", "book", "novel", "novels", "poetry"],
  cooking: ["cook", "cooking", "bake", "baking", "recipe", "recipes", "kitchen", "chef"],
  food: ["food", "eat", "eating", "foodie", "snack", "snacks", "dinner", "restaurant"],
  coffee: ["coffee", "cafe", "espresso", "latte"],
  tea: ["tea", "chai"],
  travel: ["travel", "trip", "travelling", "traveling", "flight", "abroad", "vacation", "holiday", "backpacking"],
  plants: ["plant", "plants", "garden", "gardening", "flowers"],
  art: ["art", "draw", "drawing", "paint", "painting", "design", "designing", "photography", "photo", "photos", "craft", "crafts", "pottery", "calligraphy"],
  gaming: ["game", "games", "gaming", "chess", "puzzle", "puzzles"],
  learning: ["learn", "learning", "study", "studying", "exam", "exams", "course", "college", "class", "classes", "school"],
  work: ["work", "working", "job", "office", "deadline", "deadlines", "interview", "internship", "meetings"],
  home: ["home", "house", "moving", "apartment", "flat", "room", "decor"],
  cozy: ["cozy", "cosy", "sleep", "sleeping", "rest", "tired", "winter", "cold", "lazy", "blanket"],
  wellness: ["stress", "stressed", "relax", "relaxing", "calm", "meditation", "health", "healthy", "wellness", "spa", "selfcare"],
  style: ["fashion", "style", "clothes", "outfit", "outfits", "wedding", "shopping", "dressing"],
  family: ["family", "kids", "baby", "grandkids", "grandchildren", "mom", "mum", "dad", "parents", "nani", "dadi", "wedding"],
  movies: ["movie", "movies", "film", "films", "series", "shows", "binge", "comedy", "cinema"],
  sweet: ["sweets", "sweet", "chocolate", "chocolates", "dessert", "desserts", "cake", "mithai", "icecream"],
};

/** Tags hinted at by a "This month I'm…" line. */
export function tagsFromLine(line: string | undefined): string[] {
  if (!line) return [];
  const words = new Set(line.toLowerCase().split(/[^a-z]+/).filter(Boolean));
  const tags: string[] = [];
  for (const [tag, keys] of Object.entries(KEYWORDS)) {
    if (keys.some((key) => words.has(key))) tags.push(tag);
  }
  // "hates clutter" style lines push away from objects.
  if (/\b(hate|hates|no more|minimal|minimalist)\b.*\b(clutter|stuff|things)\b/i.test(line)) tags.push("anti-clutter");
  return tags;
}

export function emptyNotebook(): NotebookEntry {
  return { slots: {}, tags: {}, lines: [] };
}

const RANK_WEIGHT = { first: 3, second: 2, third: 1 } as const;

function bump(entry: NotebookEntry, card: Card, weight: number): void {
  entry.slots[card.slot] = (entry.slots[card.slot] ?? 0) + weight;
  for (const tag of card.tags) entry.tags[tag] = (entry.tags[tag] ?? 0) + weight;
}

/** Records a revealed ranking in the giftee's notebook and the group's. */
export function learn(person: NotebookEntry, group: NotebookEntry, board: Card[], ranking: Ranking): void {
  const find = (id: string | undefined) => (id ? board.find((card) => card.id === id) : undefined);
  for (const key of ["first", "second", "third"] as const) {
    const card = find(ranking[key]);
    if (!card) continue;
    bump(person, card, RANK_WEIGHT[key]);
    bump(group, card, RANK_WEIGHT[key] / 2);
  }
  const first = find(ranking.first);
  if (first) person.lines.push(`Ranked "${first.name}" 1st (${SLOT_LABEL[first.slot]})`);
  const coal = find(ranking.coal);
  if (coal) {
    bump(person, coal, -3);
    bump(group, coal, -1.5);
    person.lines.push(`Coaled "${coal.name}"`);
  }
  person.lines = person.lines.slice(-6);
}

function topKeys(record: Record<string, number>, count: number, sign: 1 | -1): string[] {
  return Object.entries(record)
    .filter(([, value]) => value * sign > 0)
    .sort((a, b) => b[1] * sign - a[1] * sign)
    .slice(0, count)
    .map(([key]) => key);
}

/** Human-readable notebook lines, shown on the TV and sent to the AI. */
export function describe(person: NotebookEntry | undefined, group: NotebookEntry | undefined, line?: string): string[] {
  const out: string[] = [];
  if (line) out.push(`Says: "${line}"`);
  if (person) {
    const likes = topKeys(person.slots, 2, 1).map((slot) => SLOT_LABEL[slot as Slot]);
    if (likes.length) out.push(`Leans towards ${likes.join(" and ")}`);
    const dislikes = topKeys(person.slots, 1, -1).map((slot) => SLOT_LABEL[slot as Slot]);
    if (dislikes.length) out.push(`Not into ${dislikes.join(", ")}`);
    const into = topKeys(person.tags, 3, 1);
    if (into.length) out.push(`Into ${into.join(", ")}`);
    out.push(...person.lines.slice(-3));
  }
  if (group) {
    const groupLikes = topKeys(group.slots, 1, 1).map((slot) => SLOT_LABEL[slot as Slot]);
    if (groupLikes.length) out.push(`This group tends to love ${groupLikes.join(", ")}`);
  }
  return out.slice(0, 8);
}

export interface ElfContext {
  person?: NotebookEntry;
  group?: NotebookEntry;
  line?: string;
  /** When true, ignore everything but the prior (Tinsel's cold first guess). */
  cold?: boolean;
}

/** Scores every card for a giftee. Higher is more likely to be wanted. */
export function scoreCards(board: Card[], ctx: ElfContext): Map<string, number> {
  const scores = new Map<string, number>();
  const lineTags = ctx.cold ? [] : tagsFromLine(ctx.line);
  const antiClutter = lineTags.includes("anti-clutter");
  for (const card of board) {
    let score = PRIOR[card.slot];
    if (!ctx.cold) {
      score += 1.0 * (ctx.person?.slots[card.slot] ?? 0);
      score += 0.5 * (ctx.group?.slots[card.slot] ?? 0);
      for (const tag of card.tags) {
        score += 0.6 * (ctx.person?.tags[tag] ?? 0);
        score += 0.2 * (ctx.group?.tags[tag] ?? 0);
        if (lineTags.includes(tag)) score += 2.5;
      }
      if (antiClutter && (card.slot === "experience" || card.slot === "treat" || card.tags.includes("family"))) score += 2;
      if (antiClutter && (card.slot === "practical" || card.slot === "cozy")) score -= 1.5;
    }
    scores.set(card.id, score);
  }
  return scores;
}

export function rankByScore(board: Card[], scores: Map<string, number>, rand: () => number): string[] {
  const jitter = new Map(board.map((card) => [card.id, rand() * 0.01]));
  return board
    .slice()
    .sort((a, b) => (scores.get(b.id)! + jitter.get(b.id)!) - (scores.get(a.id)! + jitter.get(a.id)!))
    .map((card) => card.id);
}

/** Tinsel without the AI: ranks the board from the notebook, the line and the prior. */
export function tinselHeuristic(board: Card[], ctx: ElfContext, seed: number, turn: number): { ranking: string[]; read: string } {
  const rand = rngFor(seed, "tinsel", turn);
  const ranking = rankByScore(board, scoreCards(board, ctx), rand);
  const top = board.find((card) => card.id === ranking[0])!;
  let read: string;
  const lineTags = tagsFromLine(ctx.line).filter((tag) => tag !== "anti-clutter");
  const matched = top.tags.find((tag) => lineTags.includes(tag));
  if (ctx.cold || (!ctx.person && !ctx.line)) {
    read = "Recipients love useful stuff more than givers think, so I bet practical.";
  } else if (ctx.line && matched) {
    read = `You said "${ctx.line}", so ${top.name.toLowerCase()} felt right.`;
  } else if (ctx.person && Object.keys(ctx.person.slots).length > 0) {
    read = `Your notebook says ${SLOT_LABEL[top.slot]}, so I went with ${top.name.toLowerCase()}.`;
  } else {
    read = `This group keeps loving ${SLOT_LABEL[top.slot]}, so I followed the crowd.`;
  }
  return { ranking: ranking.slice(0, 3), read };
}

/** Sprig always plays it safe and practical. */
export function sprigPick(board: Card[], seed: number, turn: number): string {
  const rand = rngFor(seed, "sprig", turn);
  return rankByScore(board, scoreCards(board, { cold: true }), rand)[0]!;
}

/** Holly is the chaos elf: wildcards and experiences most of the time. */
export function hollyPick(board: Card[], seed: number, turn: number): string {
  const rand = rngFor(seed, "holly", turn);
  const wild = board.filter((card) => card.slot === "wildcard" || card.slot === "experience");
  if (wild.length > 0 && rand() < 0.7) return pick(wild, rand).id;
  return pick(board, rand).id;
}

/**
 * Tinsel's handicap in party games: humans should win about 55–65% of turns.
 * Picks Tinsel's #1 with probability p, otherwise #2. Disclosed on /how.
 */
export function calibratedPick(ranking: string[], recent: ("elf" | "humans")[], seed: number, turn: number): { pick: string; p: number } {
  let p = 0.6;
  const lastTwo = recent.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((r) => r === "elf")) p = 0.3;
  if (lastTwo.length === 2 && lastTwo.every((r) => r === "humans")) p = 0.85;
  const rand = rngFor(seed, "calibrate", turn);
  const choice = rand() < p ? ranking[0] : ranking[1] ?? ranking[0];
  return { pick: choice!, p };
}

/** A wish-card line from the notebook, used when the AI is off or slow. */
export function heuristicCardRead(person: NotebookEntry | undefined): string {
  if (!person) return "A blank page. Play again and let your friends write it.";
  const likes = topKeys(person.slots, 2, 1).map((slot) => SLOT_LABEL[slot as Slot]);
  const nope = topKeys(person.slots, 1, -1).map((slot) => SLOT_LABEL[slot as Slot])[0];
  const tags = topKeys(person.tags, 2, 1);
  const parts: string[] = [];
  if (likes.length) parts.push(`You light up for ${likes.join(" and ")}`);
  if (tags.length) parts.push(`anything with ${tags.join(" or ")}`);
  let line = parts.join(", ");
  if (nope) line += `${line ? ". " : ""}Skip the ${nope}.`;
  else if (line) line += ".";
  return (line || "You keep the elves guessing.").slice(0, 140);
}

export function archetypeFor(slots: Partial<Record<Slot, number>>, hitRate: number | undefined): Archetype {
  if (hitRate !== undefined && hitRate >= 0.5) return "open-book";
  if (hitRate !== undefined && hitRate <= 0.15) return "mystery-box";
  const top = topKeys(slots as Record<string, number>, 1, 1)[0] as Slot | undefined;
  if (top === "experience" || top === "wildcard") return "experience-seeker";
  if (top === "cozy" || top === "treat") return "cozy-soul";
  return "practical-elf";
}

export const ARCHETYPES: Record<Archetype, { title: string; blurb: string }> = {
  "open-book": { title: "Open Book", blurb: "Your friends read you like a favourite story." },
  "mystery-box": { title: "Mystery Box", blurb: "Nobody saw your picks coming. Send them this card." },
  "practical-elf": { title: "Practical Elf", blurb: "Useful beats flashy, every single time." },
  "experience-seeker": { title: "Experience Seeker", blurb: "You'd rather do something than own something." },
  "cozy-soul": { title: "Cosy Soul", blurb: "Warm drinks, soft things, slow evenings." },
};
