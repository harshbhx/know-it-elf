// Sticker-dot confetti for the big moments (see "Marks" in DESIGN.md):
// a human hitting the giftee's 1st choice, and the finale. One burst at a
// time, smaller on phones, and nothing at all with prefers-reduced-motion.
import confetti from "canvas-confetti";

// Sticker confetti: the friends' sticker colours, the giftee's red and Tinsel's foil.
const TOKENS = [
  "--color-sticker-blue",
  "--color-sticker-orange",
  "--color-sticker-purple",
  "--color-sticker-teal",
  "--color-sticker-pink",
  "--color-sticker-yellow",
  "--color-marker",
  "--color-foil",
];
let lastBurst = 0;

function palette(): string[] {
  const style = getComputedStyle(document.documentElement);
  const colors = TOKENS.map((name) => style.getPropertyValue(name).trim()).filter(Boolean);
  return colors.length > 0 ? colors : ["#2B45D6", "#FF8A00", "#A44BDE", "#00A3B4", "#E3262E", "#C9993A"];
}

export function celebrate(kind: "hit" | "finale"): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const now = Date.now();
  if (now - lastBurst < 1_500) return;
  lastBurst = now;
  const small = window.innerWidth < 640;
  const colors = palette();
  const base = {
    colors,
    disableForReducedMotion: true,
    ticks: 180,
    gravity: 1.1,
    scalar: small ? 0.8 : 1,
    shapes: ["circle"] as confetti.Shape[],
    zIndex: 50,
  };
  if (kind === "hit") {
    void confetti({ ...base, particleCount: small ? 40 : 80, spread: 70, startVelocity: 38, origin: { x: 0.5, y: 0.65 } });
    return;
  }
  void confetti({ ...base, particleCount: small ? 50 : 90, angle: 60, spread: 60, startVelocity: 48, origin: { x: 0, y: 0.75 } });
  void confetti({ ...base, particleCount: small ? 50 : 90, angle: 120, spread: 60, startVelocity: 48, origin: { x: 1, y: 0.75 } });
}
