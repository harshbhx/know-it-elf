// Small buzzes on phones that support them (Android browsers; iPhones ignore
// navigator.vibrate). Muting the game also mutes these.
import { isMuted } from "./sound.ts";

const PATTERNS = {
  /** Selecting a gift. */
  tap: 8,
  /** Locking in a ranking or a pick. */
  lock: [14, 50, 14],
  /** Your pick scored in the reveal. */
  win: [18, 60, 30, 60, 50],
  /** Your pick was the coal. */
  coal: 90,
} as const;

export type Buzz = keyof typeof PATTERNS;

export function buzz(kind: Buzz): void {
  if (isMuted() || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(PATTERNS[kind] as number | number[]);
  } catch {
    // Some browsers throw when vibration isn't allowed yet (no tap so far).
  }
}
