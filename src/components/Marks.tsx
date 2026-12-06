// The marks people make on a catalog page (see "Marks" in DESIGN.md):
// the giftee's marker circles and coal X, friends' stickers, Tinsel's foil
// seal and the highlighter. Every wobble comes from a seed, so a mark looks
// hand-made but is drawn the same way on the TV and on every phone.
import { useId, type CSSProperties, type ReactNode } from "react";
import type { Seat } from "../../shared/types.ts";
import { Icon } from "./Icon.tsx";

// ── Seeded randomness ───────────────────────────────────────────────────

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a tiny, good-enough PRNG. */
export function seeded(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => Math.round(n * 10) / 10;

/** A smooth path through points (Catmull-Rom turned into cubic Béziers). */
function smooth(points: [number, number][]): string {
  if (points.length < 2) return "";
  let d = `M${f(points[0]![0])} ${f(points[0]![1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1: [number, number] = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: [number, number] = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/**
 * A marker loop around a box of 100 × 100 units: slightly tilted, slightly
 * wobbly, and overshooting where the stroke closes, like a real circle.
 */
export function loopPath(
  seed: string,
  box: { cx: number; cy: number; rx: number; ry: number; n?: number } = { cx: 50, cy: 51, rx: 50, ry: 49, n: 3 },
): string {
  const r = seeded(seed);
  const cx = box.cx + (r() - 0.5) * 4;
  const cy = box.cy + (r() - 0.5) * 4;
  const rx = box.rx + r() * 3;
  const ry = box.ry + r() * 3;
  const tilt = (r() - 0.5) * 0.22;
  // Start (and overshoot) at the top right, where the numeral gets written.
  const start = -Math.PI * (0.14 + r() * 0.26);
  const sweep = Math.PI * 2 + 0.38 + r() * 0.32;
  const p1 = r() * Math.PI * 2;
  const p2 = r() * Math.PI * 2;
  // n = 2 is an ellipse; higher values square it off to hug a tile, the way
  // you'd circle a box rather than a coin.
  const n = box.n ?? 2;
  const steps = 36;
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + sweep * t;
    const wobble = 1 + 0.025 * Math.sin(2 * a + p1) + 0.015 * Math.sin(3 * a + p2);
    const spiral = 1.035 - 0.07 * t;
    const c = Math.cos(a);
    const si = Math.sin(a);
    const ex = rx * wobble * spiral * Math.sign(c) * Math.abs(c) ** (2 / n);
    const ey = ry * wobble * spiral * Math.sign(si) * Math.abs(si) ** (2 / n);
    points.push([cx + ex * Math.cos(tilt) - ey * Math.sin(tilt), cy + ex * Math.sin(tilt) + ey * Math.cos(tilt)]);
  }
  return smooth(points);
}

/** The two strokes of a scribbled X. */
export function crossPaths(seed: string): [string, string] {
  const r = seeded(seed);
  const j = () => (r() - 0.5) * 8;
  const a = `M${f(14 + j())} ${f(18 + j())} Q${f(52 + j())} ${f(44 + j())} ${f(86 + j())} ${f(84 + j())}`;
  const b = `M${f(84 + j())} ${f(16 + j())} Q${f(46 + j())} ${f(54 + j())} ${f(18 + j())} ${f(86 + j())}`;
  return [a, b];
}

// ── Marker marks ────────────────────────────────────────────────────────

export type Rank = 1 | 2 | 3;
export const RANK_WORDS: Record<Rank, string> = { 1: "1st", 2: "2nd", 3: "3rd" };

/** The giftee's circle with its handwritten numeral, laid over a gift tile. */
export function RankLoop({ seed, rank, draw = true }: { seed: string; rank: Rank; draw?: boolean }) {
  const r = seeded(`${seed}:n`);
  const tilt = (r() - 0.5) * 16;
  return (
    <span className={`mark mark-rank${draw ? " draw" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mark-svg">
        <path d={loopPath(`${seed}:${rank}`)} pathLength={1} />
      </svg>
      <span className="mark-numeral" style={{ "--tilt": `${tilt}deg` } as CSSProperties}>
        {rank}
      </span>
    </span>
  );
}

/** The coal: a charcoal X over a gift tile. */
export function CoalCross({ seed, draw = true }: { seed: string; draw?: boolean }) {
  const [a, b] = crossPaths(`${seed}:coal`);
  return (
    <span className={`mark mark-coal${draw ? " draw" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mark-svg">
        <path d={a} pathLength={1} />
        <path d={b} pathLength={1} className="second" />
      </svg>
    </span>
  );
}

/** A small scribbled X to sit next to text ("Mark coal"). */
export function CoalGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="coal-glyph">
      <path d="M4.5 5.5 Q12 11 19.5 19" />
      <path d="M19 4.5 Q11.5 12.5 5 19.5" />
    </svg>
  );
}

/** A small marker loop to sit next to text ("Circle your top three"). */
export function LoopGlyph({ size = 22, seed = "glyph" }: { size?: number; seed?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="loop-glyph">
      <path d={loopPath(seed, { cx: 50, cy: 50, rx: 40, ry: 36 })} />
    </svg>
  );
}

// ── Stickers ────────────────────────────────────────────────────────────

export interface StickerColor {
  bg: string;
  fg: string;
}

/** The eight friend colours, in join order. Text colour is whichever passes 4.5:1. */
const STICKERS: StickerColor[] = [
  { bg: "var(--color-sticker-blue)", fg: "var(--color-page)" },
  { bg: "var(--color-sticker-orange)", fg: "var(--color-fir-deep)" },
  { bg: "var(--color-sticker-purple)", fg: "var(--color-page)" },
  { bg: "var(--color-sticker-teal)", fg: "var(--color-fir-deep)" },
  { bg: "var(--color-sticker-pink)", fg: "var(--color-fir-deep)" },
  { bg: "var(--color-sticker-green)", fg: "var(--color-page)" },
  { bg: "var(--color-sticker-yellow)", fg: "var(--color-fir-deep)" },
  { bg: "var(--color-sticker-kraft)", fg: "var(--color-page)" },
];

const ELF_STICKERS: Record<string, StickerColor> = {
  sprig: { bg: "var(--color-sticker-green)", fg: "var(--color-page)" },
  holly: { bg: "var(--color-sticker-purple)", fg: "var(--color-page)" },
  nani: { bg: "var(--color-sticker-kraft)", fg: "var(--color-page)" },
};

/** Gives every human seat its own sticker colour, by join order. */
export function stickerColors(seats: Seat[]): Map<string, StickerColor> {
  const map = new Map<string, StickerColor>();
  let i = 0;
  for (const seat of [...seats].sort((a, b) => a.joinedAt - b.joinedAt)) {
    if (seat.kind === "human") map.set(seat.id, STICKERS[i++ % STICKERS.length]!);
    else if (ELF_STICKERS[seat.kind]) map.set(seat.id, ELF_STICKERS[seat.kind]!);
  }
  return map;
}

export function stickerFor(seat: Pick<Seat, "id" | "kind">, colors?: Map<string, StickerColor>): StickerColor {
  const known = colors?.get(seat.id) ?? ELF_STICKERS[seat.kind];
  if (known) return known;
  return STICKERS[hash(seat.id) % STICKERS.length]!;
}

/**
 * A round sticker with a player's initial (or an elf's sign). Tinsel never
 * gets a sticker: it gets the foil seal.
 */
export function Sticker({
  seat,
  colors,
  size = 36,
  tilt = true,
  pressed = true,
  label,
}: {
  seat: Pick<Seat, "id" | "kind" | "name">;
  colors?: Map<string, StickerColor>;
  size?: number;
  tilt?: boolean;
  pressed?: boolean;
  label?: string;
}) {
  if (seat.kind === "tinsel") return <FoilSeal size={size * 1.1} title={label} />;
  const color = stickerFor(seat, colors);
  const angle = tilt ? (seeded(`${seat.id}:tilt`)() - 0.5) * 16 : 0;
  const glyph =
    seat.kind === "sprig" ? (
      <Icon name="sprig" size={size * 0.5} stroke="bold" />
    ) : seat.kind === "holly" ? (
      <Icon name="holly" size={size * 0.5} stroke="bold" />
    ) : seat.kind === "nani" ? (
      <Icon name="nani" size={size * 0.52} stroke="bold" />
    ) : (
      (seat.name.trim()[0] ?? "?").toUpperCase()
    );
  return (
    <span
      className={`sticker${pressed ? " pressed" : ""}`}
      style={{ "--sticker-bg": color.bg, "--sticker-fg": color.fg, "--size": `${size}px`, "--tilt": `${angle}deg` } as CSSProperties}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {glyph}
    </span>
  );
}

/** An empty sticker spot: someone who hasn't sealed yet. */
export function StickerSlot({ size = 36 }: { size?: number }) {
  return <span className="sticker-slot" style={{ "--size": `${size}px` } as CSSProperties} aria-hidden="true" />;
}

// ── Foil ────────────────────────────────────────────────────────────────

/** Tinsel's mark: a scalloped gold foil seal with an elf hat. */
export function FoilSeal({ size = 48, title, stamp = false }: { size?: number; title?: string; stamp?: boolean }) {
  const face = `foil-${useId().replace(/:/g, "")}`;
  const bumps = 22;
  const points = Array.from({ length: bumps * 2 }, (_, i) => {
    const a = (i / (bumps * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? 31 : 28.4;
    return `${f(32 + Math.cos(a) * rad)},${f(32 + Math.sin(a) * rad)}`;
  }).join(" ");
  return (
    <svg
      className={`foil-seal${stamp ? " stamp" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={face} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--color-foil-light)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--color-foil)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-foil-deep)" }} />
        </linearGradient>
      </defs>
      <polygon points={points} fill={`url(#${face})`} />
      <circle cx="32" cy="32" r="22.5" className="rim" />
      <circle cx="32" cy="32" r="19.5" className="rim-light" />
      {/* Tinsel's hat: a curled cone, a band and a bell */}
      <g className="hat">
        <path d="M22.4 39 C22.6 31.4 26 24.8 31.4 20.8 C35.8 17.5 41.4 16.8 46.4 19 C42.6 19.9 40.3 22.8 39.8 26.7 C39.3 30.6 40.3 34.9 42 39 Z" />
        <rect x="20" y="38" width="24" height="5.6" rx="2.8" />
        <circle cx="47.2" cy="19.4" r="3.3" />
      </g>
    </svg>
  );
}

// ── Highlighter ─────────────────────────────────────────────────────────

export function Highlight({ children, wipe = false }: { children: ReactNode; wipe?: boolean }) {
  return <mark className={`hl${wipe ? " wipe" : ""}`}>{children}</mark>;
}
