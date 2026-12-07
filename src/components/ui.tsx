import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Gift } from "lucide-react";
import { Icon } from "./Icon.tsx";
import { CoalGlyph, RankGlyph, RANK_WORDS, type Rank } from "./Marks.tsx";
import type { Card, Seat, ViewState } from "../../shared/types.ts";
import { ElfAvatar, Wordmark } from "../art/Art.tsx";
import { GIFT_ICONS } from "../lib/icons.generated.tsx";
import { SLOT_NAMES } from "../lib/format.ts";
import { giftPhoto } from "../lib/photos.ts";
import { onLinkClick } from "../lib/router.ts";
import { isMuted, onMuteChange, setMuted, unlockAudio } from "../lib/sound.ts";

// The light, shared pieces: the shell, gift cards and board pages. The game's
// heavier pieces (boards, the reveal, scores) live in game.tsx, so the landing
// page doesn't download them.

export const LETTERS = "ABCDEFGH";

/** Reads a token's real value, for things that draw on a canvas. */
export function cssColor(value: string): string {
  const name = value.match(/^var\((--[^)]+)\)$/)?.[1];
  if (!name || typeof window === "undefined") return value;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#E31C3F";
}

// ── Shell ───────────────────────────────────────────────────────────────

export type Section = "solo" | "host" | "join" | "how";

const TABS: { id: Section; href: string; label: string; icon: "sparkle" | "host" | "join" }[] = [
  { id: "solo", href: "/solo", label: "Play solo", icon: "sparkle" },
  { id: "host", href: "/host", label: "Host a party", icon: "host" },
  { id: "join", href: "/join", label: "Join a game", icon: "join" },
];

export function Shell({
  children,
  wide,
  current,
  bare,
  stage,
}: {
  children: ReactNode;
  wide?: boolean;
  current?: Section;
  /** No product tabs or footer: for the TV and the phone in the middle of a game. */
  bare?: boolean;
  /** A game in progress: a soft grey stage with the boards and panels on white. */
  stage?: boolean;
}) {
  return (
    <div className={`shell${wide ? " is-wide" : ""}${bare ? " is-bare" : ""}${stage ? " is-stage" : ""}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topnav">
        <div className="topnav-inner">
          <a href="/" className="brand" onClick={onLinkClick} aria-label="Know-It-Elf, home">
            <Wordmark />
          </a>
          {!bare && (
            <nav className="tabs" aria-label="Play">
              {TABS.map((t) => (
                <a
                  key={t.id}
                  className="tab"
                  href={t.href}
                  onClick={(e) => {
                    unlockAudio();
                    onLinkClick(e);
                  }}
                  aria-current={current === t.id ? "page" : undefined}
                >
                  <Icon name={t.icon} size={20} />
                  {t.label}
                </a>
              ))}
            </nav>
          )}
          <nav className="utility" aria-label="More">
            <a className="utility-link" href="/how" onClick={onLinkClick} aria-current={current === "how" ? "page" : undefined}>
              How it's built
            </a>
            <a className="utility-link" href="/docs/">
              Docs
            </a>
            <MuteButton />
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      {!bare && <Footer />}
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-cols">
          <section>
            <h2>Play</h2>
            <ul>
              <li>
                <a href="/solo" onClick={onLinkClick}>
                  Play solo
                </a>
              </li>
              <li>
                <a href="/host" onClick={onLinkClick}>
                  Host a party on a TV
                </a>
              </li>
              <li>
                <a href="/join" onClick={onLinkClick}>
                  Join with a room code
                </a>
              </li>
            </ul>
          </section>
          <section>
            <h2>Learn</h2>
            <ul>
              <li>
                <a href="/how" onClick={onLinkClick}>
                  How it's built
                </a>
              </li>
              <li>
                <a href="/docs/">Documentation</a>
              </li>
              <li>
                <a href="/how#privacy" onClick={onLinkClick}>
                  Privacy
                </a>
              </li>
              <li>
                <a href="/how#photos" onClick={onLinkClick}>
                  Photo credits
                </a>
              </li>
            </ul>
          </section>
          <section>
            <h2>Project</h2>
            <ul>
              <li>
                <a href="https://github.com/harshbhx/know-it-elf">Source code on GitHub</a>
              </li>
              <li>
                <a href="/docs/design-system/">Design system</a>
              </li>
              <li>Made for Netlify Unwrapped 2026</li>
            </ul>
          </section>
        </div>
        <div className="legal">
          <span>© 2026 Harsh Bhanushali</span>
          <span>MIT licence</span>
          <span>No accounts, no ads, no tracking</span>
        </div>
      </div>
    </footer>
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
      <Icon name={muted ? "muted" : "sound"} size={18} />
    </button>
  );
}

// ── Gifts ───────────────────────────────────────────────────────────────

/** The gift's photo, on its own tone while it loads; the deck icon if a photo is missing. */
export function GiftPhoto({ card, sizes = "(min-width: 1128px) 260px, (min-width: 744px) 22vw, 46vw" }: { card: Pick<Card, "id" | "icon" | "slot">; sizes?: string }) {
  const photo = giftPhoto(card.id);
  if (!photo) {
    const Glyph = GIFT_ICONS[card.icon] ?? Gift;
    return (
      <span className="photo-fallback">
        <Glyph size={44} strokeWidth={1.5} aria-hidden="true" />
      </span>
    );
  }
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      alt=""
      loading="lazy"
      decoding="async"
      width={480}
      height={480}
      style={{ backgroundColor: photo.tone }}
      onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "")}
    />
  );
}

/** A small rank mark for lists: the numeral badge, or the coal badge. */
export function RankBadge({ rank }: { rank: Rank | "coal" }) {
  if (rank === "coal") {
    return (
      <span className="rank-badge" role="img" aria-label="Coal">
        <CoalGlyph size={32} />
      </span>
    );
  }
  return (
    <span className="rank-badge" role="img" aria-label={`${RANK_WORDS[rank]} choice`}>
      <RankGlyph rank={rank} size={32} />
    </span>
  );
}

/**
 * One gift: a square photo with its letter key, marks at the top right (rank,
 * coal), avatars at the bottom left (who guessed it), then its name and kind.
 */
export function GiftTile({
  card,
  letter,
  onSelect,
  marks,
  dots,
  selected,
  coal,
  dimmed,
  miss,
  disabled,
  note,
  current,
  wrap,
  badge,
  listItem,
}: {
  card: Card;
  letter?: string;
  onSelect?: () => void;
  /** Rank badge or coal, top right. Shown, not read: say it in `note`. */
  marks?: ReactNode;
  /** Who picked it, bottom left. Shown, not read: say it in `note`. */
  dots?: ReactNode;
  selected?: boolean;
  coal?: boolean;
  dimmed?: boolean;
  miss?: boolean;
  disabled?: boolean;
  /** What the marks and dots say, for screen readers ("ranked 1st, picked by Riya"). */
  note?: string;
  /** The mark that just landed, during the reveal. */
  current?: boolean;
  /** Gift wrap over the photo during the reveal; it comes off when `open` turns true. */
  wrap?: { open: boolean; look: number; big?: boolean };
  /** A short badge at the photo's top left when there's no letter key ("Giftee favourite"). */
  badge?: string;
  /** Inside a role="list" board. Otherwise the tile is a labelled group. */
  listItem?: boolean;
}) {
  const className = ["gift", selected && "is-marked", coal && "is-coal", dimmed && "is-dimmed", miss && "is-miss", current && "is-current"]
    .filter(Boolean)
    .join(" ");
  const kind = SLOT_NAMES[card.slot];
  // The name starts with what's written on the tile (WCAG 2.5.3, label in name), then the state.
  const name = `${letter ? `${letter} ` : ""}${badge ? `${badge}: ` : ""}${card.name}, ${kind}${note ? `, ${note}` : ""}`;
  const body = (
    <>
      <span className="gift-photo">
        <GiftPhoto card={card} />
        {wrap && <GiftWrap {...wrap} />}
        {/* The trailing spaces keep the words apart for tools that read the text without layout (they hang at the line end, so nothing moves). */}
        {letter ? <span className="gift-key">{letter} </span> : badge ? <span className="fav-badge">{badge} </span> : null}
        {marks && (
          <span className="gift-marks" aria-hidden="true">
            {marks}
          </span>
        )}
        {dots && (
          <span className="gift-dots" aria-hidden="true">
            {dots}
          </span>
        )}
      </span>
      <span className="gift-text">
        <span className="gift-name">{card.name} </span>
        <span className="gift-kind">{kind}</span>
      </span>
    </>
  );
  if (!onSelect) {
    return (
      <div className={className} role={listItem ? "listitem" : "group"} aria-label={name}>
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
      aria-label={name}
      aria-keyshortcuts={letter}
    >
      {body}
    </button>
  );
}

/**
 * Wrapping paper over a gift photo. Three looks from the palette: red paper
 * with a white ribbon, ink paper with a red ribbon, white paper with a red
 * ribbon. When `open` turns true the bow lifts, the ribbon slides off and the
 * paper splits apart (instantly with reduced motion).
 */
export function GiftWrap({ open, look, big }: { open: boolean; look: number; big?: boolean }) {
  return (
    <span className={`giftwrap giftwrap-${look % 3}${big ? " giftwrap-big" : ""}`} data-open={open ? "" : undefined} aria-hidden="true">
      <span className="giftwrap-half giftwrap-l" />
      <span className="giftwrap-half giftwrap-r" />
      <span className="giftwrap-ribbon giftwrap-v" />
      <span className="giftwrap-ribbon giftwrap-h" />
      <svg className="giftwrap-bow" viewBox="0 0 64 44" focusable="false">
        <path d="M32 21C27 9 15 1 8.5 5.5 2 10 6.5 21 32 21z" />
        <path d="M32 21C37 9 49 1 55.5 5.5 62 10 57.5 21 32 21z" />
        <path d="M29.5 23 21 41l6.2-1.6 3.6 4.1L33 23z" />
        <path d="M34.5 23 43 41l-6.2-1.6-3.6 4.1L31 23z" />
        <circle cx="32" cy="21.5" r="5.2" />
      </svg>
    </span>
  );
}

/** A board page: whose gifts and the budget, then the grid of cards. */
export function CatalogPage({
  title,
  meta,
  aside,
  children,
  footer,
  className,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`catalog${className ? ` ${className}` : ""}`}>
      {(title || meta || aside) && (
        <header className="catalog-head">
          <div>
            {title && <h2>{title}</h2>}
            {meta && <p className="catalog-meta">{meta}</p>}
          </div>
          {aside}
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
