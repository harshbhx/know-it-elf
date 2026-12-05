import { rngFor, pick } from "./rng.ts";

const ADJECTIVES = [
  "Jolly", "Brave", "Sparkly", "Cosy", "Sneaky", "Merry", "Clever", "Snug", "Fizzy", "Lucky",
  "Toasty", "Breezy", "Cheery", "Dapper", "Frosty", "Giddy", "Humble", "Jazzy", "Nimble", "Plucky",
  "Rosy", "Sunny", "Twinkly", "Witty", "Zesty", "Bouncy", "Cuddly", "Dreamy", "Glowy", "Peppy",
];

const NOUNS = [
  "Pinecone", "Biscuit", "Mitten", "Snowdrop", "Gingersnap", "Lantern", "Marigold", "Pudding", "Ribbon", "Sprout",
  "Cocoa", "Diya", "Jalebi", "Laddoo", "Muffin", "Nutmeg", "Pebble", "Pumpkin", "Sparkler", "Teacup",
  "Tinsel", "Walnut", "Bauble", "Candle", "Comet", "Garland", "Kulfi", "Mango", "Pretzel", "Toffee",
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

/** Cleans a display name. Returns undefined when it should be replaced by a generated one. */
export function cleanName(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const text = raw.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
  if (!text) return undefined;
  if (isBlocked(text) || URLISH.test(text) || PHONEISH.test(text)) return undefined;
  return text;
}

/** Cleans the optional "This month I'm…" line (max 40 characters). */
export function cleanLine(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const text = raw.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!text) return undefined;
  if (isBlocked(text) || URLISH.test(text) || PHONEISH.test(text)) return undefined;
  return text;
}
