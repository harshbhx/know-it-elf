import type { CSSProperties, ReactNode } from "react";
import { Lock, ThumbsDown } from "lucide-react";
import type { Seat } from "../../shared/types.ts";

// The marks that land on a gift photo (see "Marks" in DESIGN.md): the giftee's
// rank badges and coal, the guessers' avatars, and Tinsel's sealed guess. They
// sit where Airbnb puts the heart and the "Guest favourite" badge, and they are
// numerals and shapes as well as colour, so nothing depends on colour alone.

export type Rank = 1 | 2 | 3;
export const RANK_WORDS: Record<Rank, string> = { 1: "1st", 2: "2nd", 3: "3rd" };

/** The giftee's rank on a photo: a round badge with the numeral, red for the 1st choice. */
export function RankMark({ rank }: { rank: Rank }) {
  return (
    <span className={`rank-mark r${rank}`} role="img" aria-label={`${RANK_WORDS[rank]} choice`}>
      <span aria-hidden="true">{rank}</span>
    </span>
  );
}

/** Coal on a photo: an ink badge with a thumbs-down. The card itself greys the photo. */
export function CoalMark() {
  return (
    <span className="coal-mark" role="img" aria-label="Coal">
      <ThumbsDown size={18} strokeWidth={2.25} aria-hidden="true" />
    </span>
  );
}

/** A small rank numeral for lists, hints and buttons. */
export function RankGlyph({ rank, size = 24 }: { rank: Rank; size?: number }) {
  return (
    <span className={`rank-glyph r${rank}`} style={{ "--size": `${size}px` } as CSSProperties} aria-hidden="true">
      {rank}
    </span>
  );
}

/** A small coal badge for lists, hints and buttons. */
export function CoalGlyph({ size = 24 }: { size?: number }) {
  return (
    <span className="coal-glyph" style={{ "--size": `${size}px` } as CSSProperties} aria-hidden="true">
      <ThumbsDown size={Math.round(size * 0.56)} strokeWidth={2.25} />
    </span>
  );
}

// ── Players ─────────────────────────────────────────────────────────────

export interface AvatarColor {
  bg: string;
  fg: string;
}

/** Airbnb's 2014 palette, in join order (see "Players" in DESIGN.md). */
const PALETTE: AvatarColor[] = [
  { bg: "var(--color-avatar-blue)", fg: "var(--color-on-dark)" },
  { bg: "var(--color-avatar-orange)", fg: "var(--color-ink)" },
  { bg: "var(--color-avatar-plum)", fg: "var(--color-on-dark)" },
  { bg: "var(--color-avatar-sun)", fg: "var(--color-ink)" },
  { bg: "var(--color-avatar-teal)", fg: "var(--color-on-dark)" },
  { bg: "var(--color-avatar-lime)", fg: "var(--color-ink)" },
  { bg: "var(--color-avatar-slate)", fg: "var(--color-on-dark)" },
  { bg: "var(--color-avatar-sky)", fg: "var(--color-ink)" },
];
const TINSEL: AvatarColor = { bg: "var(--color-tinsel)", fg: "var(--color-on-dark)" };
/** Sprig, Holly and Nani: ink, so only Tinsel is ever green. */
const HELPER: AvatarColor = { bg: "var(--color-ink)", fg: "var(--color-on-dark)" };

/** Colours by join order, so the same player has the same colour on every screen. */
export function avatarColors(seats: Seat[]): Map<string, AvatarColor> {
  const map = new Map<string, AvatarColor>();
  let i = 0;
  for (const seat of [...seats].sort((a, b) => a.joinedAt - b.joinedAt)) {
    if (seat.kind !== "human") continue;
    map.set(seat.id, PALETTE[i++ % PALETTE.length]!);
  }
  return map;
}

export function avatarFor(seat: Pick<Seat, "id" | "kind">, colors?: Map<string, AvatarColor>): AvatarColor {
  if (seat.kind === "tinsel") return TINSEL;
  if (seat.kind !== "human") return HELPER;
  return colors?.get(seat.id) ?? PALETTE[0]!;
}

export function initial(name: string): string {
  return [...name.trim()][0]?.toUpperCase() ?? "?";
}

/** A player's round avatar: their initial on their colour, with a white ring so it reads on a photo. */
export function PlayerDot({
  seat,
  colors,
  size = 30,
  label,
}: {
  seat: Pick<Seat, "id" | "kind" | "name">;
  colors?: Map<string, AvatarColor>;
  size?: number;
  label?: string;
}) {
  const c = avatarFor(seat, colors);
  return (
    <span
      className="player-dot"
      style={{ "--size": `${size}px`, "--bg": c.bg, "--fg": c.fg } as CSSProperties}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label ?? seat.name}
    >
      {initial(seat.name)}
    </span>
  );
}

/** An empty avatar spot: someone who hasn't locked in yet. */
export function EmptyDot({ size = 30 }: { size?: number }) {
  return <span className="empty-dot" style={{ "--size": `${size}px` } as CSSProperties} aria-hidden="true" />;
}

// ── Tinsel ──────────────────────────────────────────────────────────────

/** Tinsel's mark: an elf hat, drawn like a Lucide icon so it sits with the rest. */
export function ElfHat({ size = 20, strokeWidth = 2 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5.5 16.5C6.4 10.9 10 6.6 16.6 5.2c-1.7 3.2-1.9 7-1 11.3" />
      <circle cx="18.6" cy="4.6" r="1.9" />
      <rect x="3.5" y="16.5" width="14.5" height="3.6" rx="1.8" />
    </svg>
  );
}

/**
 * Tinsel's sealed guess. As a chip (on a photo or in a list), a green pill with
 * a lock; otherwise Tinsel's round avatar.
 */
export function TinselSeal({ size = 30, chip = false, title }: { size?: number; chip?: boolean; title?: string }) {
  if (chip) {
    return (
      <span className="tinsel-chip" role="img" aria-label={title ?? "Tinsel's sealed guess"} title={title ?? "Tinsel's sealed guess"}>
        <Lock size={13} strokeWidth={2.5} aria-hidden="true" />
        Tinsel
      </span>
    );
  }
  return (
    <span
      className="tinsel-avatar"
      style={{ "--size": `${size}px` } as CSSProperties}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <ElfHat size={Math.round(size * 0.6)} strokeWidth={size > 40 ? 1.75 : 2.1} />
    </span>
  );
}

/** Your own row in a list: a quiet grey pill behind your name. */
export function YouMark({ children }: { children: ReactNode }) {
  return <mark className="you-mark">{children}</mark>;
}

/**
 * Airbnb's "Guest favourite", for gifts: a white pill at the photo's top left on
 * gifts that giftees rank highest, as counted by the server from every reveal.
 */
export function FavouriteBadge() {
  return <span className="fav-badge">Giftee favourite</span>;
}
