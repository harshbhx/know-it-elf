import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Gift } from "lucide-react";
import { Icon } from "./Icon.tsx";
import { RANK_WORDS, CoalGlyph, loopPath, type Rank } from "./Marks.tsx";
import type { Card, Seat, ViewState } from "../../shared/types.ts";
import { ElfAvatar, Wordmark } from "../art/Art.tsx";
import { GIFT_ICONS } from "../lib/icons.generated.tsx";
import { SLOT_NAMES } from "../lib/format.ts";
import { onLinkClick } from "../lib/router.ts";
import { isMuted, onMuteChange, setMuted, unlockAudio } from "../lib/sound.ts";

// The light, shared pieces: the shell, gift tiles and catalog pages. The game's
// heavier pieces (boards, the reveal, scores) live in game.tsx, so the landing
// page doesn't download them.

export const LETTERS = "ABCDEFGH";

/** Reads a token's real value, for things that draw on a canvas. */
export function cssColor(value: string): string {
  const name = value.match(/^var\((--[^)]+)\)$/)?.[1];
  if (!name || typeof window === "undefined") return value;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#E3262E";
}

// ── Shell ───────────────────────────────────────────────────────────────

export function Shell({ children, wide, current }: { children: ReactNode; wide?: boolean; current?: string }) {
  return (
    <div className={`shell${wide ? " is-wide" : ""}`}>
      <a className="skip" href="#main">
        Skip to the game
      </a>
      <header className="topbar">
        <a href="/" className="brand" onClick={onLinkClick} aria-label="Know-It-Elf, home">
          <Wordmark />
        </a>
        <nav aria-label="Main">
          <a className="navlink" href="/how" onClick={onLinkClick} aria-current={current === "how" ? "page" : undefined}>
            How it's built
          </a>
          <a className="navlink" href="/docs/">
            Docs
          </a>
          <MuteButton />
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="footer">
        <p>Made by Harsh Bhanushali for Netlify Unwrapped 2026. No accounts, no ads, no tracking.</p>
        <ul aria-label="More">
          <li>
            <a href="/how" onClick={onLinkClick}>
              Under the hood
            </a>
          </li>
          <li>
            <a href="/how#privacy" onClick={onLinkClick}>
              Privacy
            </a>
          </li>
          <li>
            <a href="/docs/">Docs</a>
          </li>
          <li>
            <a href="https://github.com/harshbhx/know-it-elf">Source</a>
          </li>
        </ul>
      </footer>
    </div>
  );
}

export function MuteButton() {
  const [muted, set] = useState(isMuted());
  useEffect(() => onMuteChange(set), []);
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={() => {
        unlockAudio();
        setMuted(!muted);
      }}
      aria-label={muted ? "Turn sound on" : "Mute sound"}
      aria-pressed={muted}
      title={muted ? "Sound off" : "Sound on"}
    >
      <Icon name={muted ? "muted" : "sound"} />
    </button>
  );
}

// ── Gifts ───────────────────────────────────────────────────────────────

/** The gift's "product photo": its icon printed on a tint that says its kind. */
export function GiftIcon({ card, size = 64 }: { card: Pick<Card, "icon" | "slot">; size?: number }) {
  const Glyph = GIFT_ICONS[card.icon] ?? Gift;
  return (
    <span className={`gift-photo slot-${card.slot}`} style={{ "--photo": `${size}px` } as CSSProperties} aria-hidden="true">
      <Glyph size={Math.round(size * 0.54)} strokeWidth={1.5} absoluteStrokeWidth />
    </span>
  );
}

/** A small rank mark for lists: the numeral inside a marker loop, or the coal X. */
export function RankBadge({ rank, seed = "badge" }: { rank: Rank | "coal"; seed?: string }) {
  if (rank === "coal") {
    return (
      <span className="rank-badge coal" role="img" aria-label="Coal">
        <CoalGlyph size={26} />
      </span>
    );
  }
  return (
    <span className="rank-badge" role="img" aria-label={RANK_WORDS[rank]} title={RANK_WORDS[rank]}>
      <svg className="badge-loop" viewBox="0 0 100 100" aria-hidden="true">
        <path d={loopPath(`${seed}:${rank}`, { cx: 50, cy: 50, rx: 40, ry: 37 })} />
      </svg>
      <span aria-hidden="true">{rank}</span>
    </span>
  );
}

/** One gift on a catalog page: its letter, kind, photo and name, with any marks over it. */
export function GiftTile({
  card,
  letter,
  onSelect,
  marks,
  selected,
  coal,
  dimmed,
  miss,
  disabled,
  label,
}: {
  card: Card;
  letter?: string;
  onSelect?: () => void;
  marks?: ReactNode;
  selected?: boolean;
  coal?: boolean;
  dimmed?: boolean;
  miss?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const className = ["gift", selected && "is-marked", coal && "is-coal", dimmed && "is-dimmed", miss && "is-miss"].filter(Boolean).join(" ");
  const body = (
    <>
      <span className="gift-key">{letter}</span>
      <GiftIcon card={card} />
      <span className="gift-text">
        <span className="gift-name">{card.name}</span>
        <span className="gift-kind">{SLOT_NAMES[card.slot]}</span>
      </span>
      {marks && <span className="gift-marks">{marks}</span>}
    </>
  );
  if (!onSelect) {
    return (
      <div className={className} role="listitem" aria-label={label ?? `${letter ? `${letter}: ` : ""}${card.name}`}>
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={className}
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={label ?? `${letter ? `${letter}: ` : ""}${card.name}`}
    >
      {body}
    </button>
  );
}

/** A catalog page: whose gifts, the budget, then the grid of tiles. */
export function CatalogPage({
  title,
  meta,
  children,
  footer,
  className,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`catalog${className ? ` ${className}` : ""}`}>
      {(title || meta) && (
        <header className="catalog-head">
          {title && <h2>{title}</h2>}
          {meta && <p className="catalog-meta">{meta}</p>}
        </header>
      )}
      {children}
      {footer && <div className="catalog-foot">{footer}</div>}
    </section>
  );
}

export function Toast({ message, onClose }: { message?: string; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onClose, 3_500);
    return () => clearTimeout(id);
  }, [message]);
  if (!message) return null;
  return (
    <div className="toast" role="alert">
      {message}
      <button type="button" className="toast-close" onClick={onClose} aria-label="Dismiss">
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}

export function PrivacyNote() {
  return (
    <p className="fine privacy">
      Know-It-Elf keeps your display name, your picks and rankings, and your wish card for this game. Tinsel (Google Gemini, through Netlify AI
      Gateway) sees only the gift board, revealed rankings and your optional “This month I’m…” line, never your name. Wish cards are private links you
      can delete any time, and everything is deleted on 31 January 2027. No accounts, no ads, no tracking.
    </p>
  );
}

export function seatMap(view?: ViewState): Map<string, Seat> {
  return new Map((view?.seats ?? []).map((s) => [s.id, s]));
}

export { ElfAvatar };
