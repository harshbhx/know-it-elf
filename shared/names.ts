import { rngFor, pick } from "./rng.ts";

const ADJECTIVES = [
  "Jolly", "Brave", "Sparkly", "Cosy", "Sneaky", "Merry", "Clever", "Snug", "Fizzy", "Lucky",
  "Toasty", "Breezy", "Cheery", "Dapper", "Frosty", "Giddy", "Humble", "Jazzy", "Nimble", "Plucky",
  "Rosy", "Sunny", "Twinkly", "Witty", "Zesty", "Bouncy", "Cuddly", "Dreamy", "Glowy", "Peppy",
];

// No elf names here ("Tinsel" was one): a generated name shouldn't pass for the AI.
const NOUNS = [
  "Pinecone", "Biscuit", "Mitten", "Snowdrop", "Gingersnap", "Lantern", "Marigold", "Pudding", "Ribbon", "Sprout",
  "Cocoa", "Diya", "Jalebi", "Laddoo", "Muffin", "Nutmeg", "Pebble", "Pumpkin", "Sparkler", "Teacup",
  "Truffle", "Walnut", "Bauble", "Candle", "Comet", "Garland", "Kulfi", "Mango", "Pretzel", "Toffee",
];

export function generateName(seed: number, salt: string | number): string {
  const rand = rngFor(seed, "name", salt);
  return `${pick(ADJECTIVES, rand)} ${pick(NOUNS, rand)}`;
}

// A small, deliberately conservative list. Anything it catches is replaced by a
// generated name, so false positives only cost a funny name.
// Matched anywhere, even inside other words (unambiguous on their own):
const BLOCKED_ANYWHERE = [
  "fuck", "shit", "bitch", "cunt", "nigg", "slut", "whore", "porn", "nazi", "hitler", "penis", "vagina",
  "retard", "chutiya", "chutia", "madarchod", "behenchod", "bhenchod", "bhosdi", "bhosda", "randi",
];
// Matched only as whole words (they hide inside ordinary words like "skill" or "Gandhi"):
const BLOCKED_WORDS = [
  "dick", "cock", "pussy", "fag", "rape", "sex", "kill", "suicide", "boob", "boobs", "tits", "bastard",
  "gaand", "gand", "lund", "lauda", "loda", "harami", "kutta", "kamina", "chod", "jhaat", "tatti",
  "mc", "bc", "bsdk",
];

function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[@4]/g, "a")
    .replace(/[3€]/g, "e")
    .replace(/[1!|]/g, "i")
    .replace(/[0]/g, "o")
    .replace(/[$5]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/[^a-z]/g, "");
}

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9@$!|]+/i)
    .map(normalise)
    .filter(Boolean);
}

export function isBlocked(text: string): boolean {
  const squashed = normalise(text);
  const words = wordsOf(text);
  return (
    BLOCKED_ANYWHERE.some((bad) => squashed.includes(bad)) ||
    BLOCKED_WORDS.some((bad) => words.includes(bad))
  );
}

const URLISH = /(https?:\/\/|www\.|\.[a-z]{2,}\/|@[a-z0-9-]+\.[a-z]{2,})/i;
const PHONEISH = /\d[\d\s-]{6,}\d/;

/** The elves' names: a player can't take them and pass for the AI. */
const RESERVED = new Set(["tinsel", "sprig", "holly", "nani"]);

const graphemes =
  typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : undefined;

/**
 * Takes the tricks out of typed text before anything else looks at it:
 * control characters and angle brackets, invisible format characters (bidi
 * overrides that flip the text around them, zero-width spaces that make a
 * name invisible) except the joiner inside an emoji, cut-off emoji halves,
 * and stacks of combining marks that spill over other lines. Then cuts it to
 * `max` characters as people see them, so an emoji is never split.
 */
export function tidyText(raw: string, max: number): string {
  const text = raw
    .normalize("NFC")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/[\u0000-\u001f\u007f-\u009f<>]/g, "")
    .replace(/(?!\u200d)\p{Cf}/gu, "")
    .replace(/(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}]\p{M}*)\u200d|\u200d(?!\p{Extended_Pictographic})/gu, "")
    .replace(/(\p{M}{3})\p{M}+/gu, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const parts = graphemes ? Array.from(graphemes.segment(text), (g) => g.segment) : Array.from(text);
  let out = "";
  let count = 0;
  for (const part of parts) {
    // A hard cap on length too: one "character" can be a long emoji sequence.
    if (count >= max || out.length + part.length > max * 4) break;
    out += part;
    count += 1;
  }
  return out.trim();
}

/** Cleans a display name. Returns undefined when it should be replaced by a generated one. */
export function cleanName(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const text = tidyText(raw, 14);
  if (!text || !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text)) return undefined;
  if (isBlocked(text) || URLISH.test(text) || PHONEISH.test(text)) return undefined;
  if (RESERVED.has(normalise(text))) return undefined;
  return text;
}

/** Cleans the optional "This month I'm…" line (max 40 characters). */
export function cleanLine(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const text = tidyText(raw, 40);
  if (!text || !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text)) return undefined;
  if (isBlocked(text) || URLISH.test(text) || PHONEISH.test(text)) return undefined;
  return text;
}
