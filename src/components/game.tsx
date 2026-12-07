import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { Icon } from "./Icon.tsx";
import {
  CoalGlyph,
  CoalMark,
  PlayerDot,
  RankGlyph,
  RankMark,
  RANK_WORDS,
  TinselSeal,
  YouMark,
  avatarColors,
  avatarFor,
  type AvatarColor,
  type Rank,
} from "./Marks.tsx";
import { CatalogPage, GiftPhoto, GiftTile, LETTERS, RankBadge, cssColor } from "./ui.tsx";
import ClickSpark from "./bits/ClickSpark.tsx";
import Counter from "./bits/Counter.tsx";
import DecryptedText from "./bits/DecryptedText.tsx";
import StatusMark from "./bits/StatusMark.tsx";
import type { Card, RevealStep, Seat, ViewState } from "../../shared/types.ts";
import { Avatar } from "../art/Art.tsx";
import { sfx, unlockAudio } from "../lib/sound.ts";
import { buzz } from "../lib/haptics.ts";
import { sha256Hex } from "../lib/hash.ts";
import { celebrate } from "../lib/celebrate.ts";
import "../styles/stage.css";

// The game's pieces: boards to rank and pick, the reveal, scores and the connection
// banner. They pull in the React Bits components and Motion, so only game
// screens load this file.

/** Sparks in the colour of the mark being made, for taps on a board. */
function Sparked({ color, children }: { color: string; children: ReactNode }) {
  const [resolved, setResolved] = useState(() => cssColor(color));
  useEffect(() => setResolved(cssColor(color)), [color]);
  return (
    // height: auto, because the default 100% made the wrapper overhang the buttons below the board.
    <ClickSpark
      sparkColor={resolved}
      sparkCount={9}
      sparkRadius={34}
      sparkSize={12}
      sparkWidth={2.5}
      duration={420}
      shape="line"
      style={{ height: "auto" }}
    >
      {children}
    </ClickSpark>
  );
}

// ── Ranking and picking ─────────────────────────────────────────────────

export interface RankDraft {
  order: string[];
  coal?: string;
}

/** The giftee's page: rank a 1st, 2nd and 3rd choice; optionally mark one as coal. */
/**
 * On a keyboard, the letter on each gift selects it (A to H), as long as the
 * focus isn't in a text field and no modifier key is held.
 */
function useLetterKeys(board: Card[], onKey: (card: Card) => void, enabled: boolean): void {
  const latest = useRef(onKey);
  latest.current = onKey;
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.key.length !== 1) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const index = LETTERS.indexOf(event.key.toUpperCase());
      const card = index >= 0 ? board[index] : undefined;
      if (!card) return;
      event.preventDefault();
      latest.current(card);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [board, enabled]);
}

/**
 * A lock-in button sends once: a second tap would only get "already sealed" back.
 * It comes back after a few seconds in case the message never reached the server
 * (the phone was reconnecting), and on every new board.
 */
function useSendOnce(board: Card[]): [boolean, () => void] {
  const [sending, setSending] = useState(false);
  const key = board.map((c) => c.id).join();
  useEffect(() => setSending(false), [key]);
  useEffect(() => {
    if (!sending) return;
    const id = setTimeout(() => setSending(false), 3_000);
    return () => clearTimeout(id);
  }, [sending]);
  return [sending, () => setSending(true)];
}

export function RankBoard({
  board,
  onSeal,
  disabled,
  title,
  meta,
}: {
  board: Card[];
  onSeal: (draft: { first: string; second: string; third: string; coal?: string }) => void;
  disabled?: boolean;
  title?: ReactNode;
  meta?: ReactNode;
}) {
  const [order, setOrder] = useState<string[]>([]);
  const [coal, setCoal] = useState<string>();
  const [coalMode, setCoalMode] = useState(false);
  const [sending, markSent] = useSendOnce(board);
  useEffect(() => {
    setOrder([]);
    setCoal(undefined);
    setCoalMode(false);
  }, [board.map((c) => c.id).join()]);

  const tap = (id: string) => {
    unlockAudio();
    buzz("tap");
    if (coalMode) {
      if (order.includes(id)) return;
      setCoal(coal === id ? undefined : id);
      setCoalMode(false);
      sfx.thud();
      return;
    }
    if (order.includes(id)) {
      setOrder(order.filter((x) => x !== id));
      return;
    }
    if (id === coal) setCoal(undefined);
    if (order.length >= 3) return;
    const next = [...order, id];
    setOrder(next);
    sfx.chime((next.length as 1 | 2 | 3) ?? 3);
  };

  useLetterKeys(board, (card) => tap(card.id), !disabled);

  const ready = order.length === 3;
  const hint = coalMode
    ? "Tap the gift you'd hate to get. It becomes the coal."
    : order.length < 3
      ? `Tap your ${RANK_WORDS[(order.length + 1) as Rank]} choice.`
      : coal
        ? "All set. Lock it in when you're happy."
        : "Top three picked. You can mark one gift as coal, then lock it in.";
  return (
    <div className="play">
      <CatalogPage title={title} meta={meta}>
        <p className="hint" role="status" aria-live="polite">
          {coalMode ? <CoalGlyph size={24} /> : <RankGlyph rank={Math.min(order.length + 1, 3) as Rank} size={24} />}
          {hint}
        </p>
        <Sparked color={coalMode ? "var(--color-ink)" : "var(--color-primary)"}>
          <div className="board" role="group" aria-label="Gifts">
            {board.map((card, i) => {
              const rank = order.indexOf(card.id);
              const isCoal = card.id === coal;
              return (
                <GiftTile
                  key={card.id}
                  card={card}
                  letter={LETTERS[i]}
                  onSelect={() => tap(card.id)}
                  selected={rank >= 0}
                  coal={isCoal}
                  disabled={disabled}
                  marks={rank >= 0 ? <RankMark rank={(rank + 1) as Rank} /> : isCoal ? <CoalMark /> : undefined}
                  note={rank >= 0 ? `ranked ${RANK_WORDS[(rank + 1) as Rank]}` : isCoal ? "marked as coal" : undefined}
                />
              );
            })}
          </div>
        </Sparked>
      </CatalogPage>
      <div className="actions">
        <div className="row">
          <button
            type="button"
            className={`btn btn-small${coalMode ? " is-on" : ""}`}
            onClick={() => setCoalMode(!coalMode)}
            disabled={disabled}
            aria-pressed={coalMode}
          >
            <CoalGlyph size={20} /> {coal ? "Change coal" : "Mark coal (optional)"}
          </button>
          {(order.length > 0 || coal) && (
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                setOrder([]);
                setCoal(undefined);
              }}
              disabled={disabled}
            >
              Clear
            </button>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-big"
          disabled={!ready || disabled || sending}
          onClick={() => {
            markSent();
            sfx.rustle();
            buzz("lock");
            onSeal({ first: order[0]!, second: order[1]!, third: order[2]!, ...(coal ? { coal } : {}) });
          }}
        >
          <Icon name="lock" /> Lock in my ranking
        </button>
      </div>
    </div>
  );
}

/** A guesser's page: pick the one gift you'd give. */
export function PickBoard({
  board,
  onSeal,
  disabled,
  me,
  colors,
  title,
  meta,
}: {
  board: Card[];
  onSeal: (cardId: string) => void;
  disabled?: boolean;
  me?: Seat;
  colors?: Map<string, AvatarColor>;
  title?: ReactNode;
  meta?: ReactNode;
}) {
  const [choice, setChoice] = useState<string>();
  const [sending, markSent] = useSendOnce(board);
  useEffect(() => setChoice(undefined), [board.map((c) => c.id).join()]);
  const choose = (id: string) => {
    unlockAudio();
    buzz("tap");
    setChoice(id);
  };
  useLetterKeys(board, (card) => choose(card.id), !disabled);
  const seat = me ?? { id: "you", kind: "human" as const, name: "You", connected: true, joinedAt: 0 };
  const color = avatarFor(seat, colors).bg;
  return (
    <div className="play">
      <CatalogPage title={title} meta={meta}>
        <p className="hint" role="status" aria-live="polite">
          <PlayerDot seat={seat} colors={colors} size={24} />
          {choice ? "Happy with it? Lock it in before the clock runs out." : "Tap the one gift you'd give them."}
        </p>
        <Sparked color={color}>
          <div className="board" role="group" aria-label="Gifts">
            {board.map((card, i) => (
              <GiftTile
                key={card.id}
                card={card}
                letter={LETTERS[i]}
                onSelect={() => choose(card.id)}
                selected={choice === card.id}
                disabled={disabled}
                dots={choice === card.id ? <PlayerDot seat={seat} colors={colors} /> : undefined}
                note={choice === card.id ? "your pick" : undefined}
              />
            ))}
          </div>
        </Sparked>
      </CatalogPage>
      <div className="actions">
        <span className="dim">
          {choice ? `You picked ${LETTERS[board.findIndex((c) => c.id === choice)]}.` : "Nobody sees your pick until the reveal."}
        </span>
        <button
          type="button"
          className="btn btn-primary btn-big"
          disabled={!choice || disabled || sending}
          onClick={() => {
            markSent();
            sfx.rustle();
            buzz("lock");
            onSeal(choice!);
          }}
        >
          <Icon name="lock" /> Lock in my pick
        </button>
      </div>
    </div>
  );
}

// ── Seal, notebook, who has sealed, timer ───────────────────────────────

/** Tinsel's seal: the hash on screen before anyone's pick is revealed, then the check. */
export function SealChip({ seal, verified }: { seal?: string; verified?: boolean }) {
  if (!seal) {
    return (
      <span className="seal-chip is-waiting" aria-live="polite">
        <TinselSeal size={28} />
        <span>Tinsel is choosing…</span>
      </span>
    );
  }
  if (verified !== undefined) {
    return (
      <span className={`seal-chip is-checked${verified ? "" : " is-broken"}`} title={`SHA-256 ${seal}`} aria-live="polite">
        <StatusMark
          status={verified ? "done" : "failed"}
          size={26}
          strokeWidth={2.4}
          color="var(--color-tinsel)"
          doneColor="var(--color-tinsel)"
          errorColor="var(--color-error-text)"
          label={null}
        />
        <span>
          {verified ? "Seal checked" : "Seal broken"} <code>{seal.slice(0, 8)}</code>
        </span>
      </span>
    );
  }
  return (
    <span className="seal-chip" title={`SHA-256 ${seal}`}>
      <TinselSeal size={28} />
      <span>
        Tinsel sealed a guess <code>{seal.slice(0, 8)}</code>
      </span>
    </span>
  );
}

/** What Tinsel has learned about the group so far. */
export function Notebook({ lines, title = "Tinsel's notes" }: { lines: string[]; title?: string }) {
  const seen = useRef(new Set<string>());
  const fresh = lines.filter((l) => !seen.current.has(l));
  useEffect(() => {
    for (const l of lines) seen.current.add(l);
  }, [lines.join("|")]);
  return (
    <section className="notebook" aria-live="polite">
      <h3>
        <TinselSeal size={28} /> {title}
      </h3>
      {lines.length === 0 ? (
        <p className="empty">A blank page. Tinsel only learns from reveals.</p>
      ) : (
        <ul>
          {lines.map((line) => (
            <li key={line} className={fresh.includes(line) ? "new" : undefined}>
              {line}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Who has locked in: an avatar for everyone who has, an empty spot for everyone else. */
export function WhoSealed({ view, names }: { view: ViewState; names: Map<string, Seat> }) {
  const turn = view.turn;
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  if (!turn) return null;
  const guessers = view.seats.filter(
    (s) => s.id !== turn.gifteeId && s.kind !== "nani" && (s.kind === "human" || s.kind === "tinsel" || turn.locked.includes(s.id)),
  );
  const giftee = names.get(turn.gifteeId);
  const gifteeDone = turn.locked.includes(turn.gifteeId);
  const done = guessers.filter((s) => turn.locked.includes(s.id) || (s.kind === "tinsel" && !!turn.elfSeal)).length + (gifteeDone ? 1 : 0);
  const total = guessers.length + (giftee?.kind === "human" ? 1 : 0);
  return (
    <section className="rail" aria-labelledby="rail-title">
      <header className="rail-head">
        <h2 id="rail-title">Locked in</h2>
        <span className="rail-count">
          {done} of {total}
        </span>
      </header>
      <ul className="rail-list" aria-label="Who has locked in">
        {giftee && giftee.kind === "human" && (
          <li className={`rail-row is-giftee${gifteeDone ? " is-done" : ""}`}>
            <span className="rail-avatar">
              <Avatar seat={giftee} size={40} colors={colors} />
              {gifteeDone && <span className="rail-check"><Icon name="copied" size={12} stroke="bold" /></span>}
            </span>
            <span className="rail-text">
              <span className="rail-name">{giftee.name}</span>
              <small>Giftee</small>
            </span>
            <span className="rail-state">{gifteeDone ? "Ranked" : <Typing label="ranking" />}</span>
          </li>
        )}
        {guessers.map((seat) => {
          const sealed = turn.locked.includes(seat.id) || (seat.kind === "tinsel" && !!turn.elfSeal);
          const away = !seat.connected && seat.kind === "human";
          return (
            <li key={seat.id} className={`rail-row${sealed ? " is-done" : ""}${away ? " is-away" : ""}`}>
              <span className="rail-avatar">
                <Avatar seat={seat} size={40} colors={colors} />
                {sealed && <span className="rail-check"><Icon name="copied" size={12} stroke="bold" /></span>}
              </span>
              <span className="rail-text">
                <span className="rail-name">{seat.name}</span>
                <small>{seat.kind === "tinsel" ? "The AI elf" : seat.kind === "human" ? "Guessing" : "Helper elf"}</small>
              </span>
              <span className="rail-state">{sealed ? "Locked" : away ? "Away" : <Typing label="picking" />}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Three dots that bounce in turn: someone is still choosing. */
function Typing({ label }: { label: string }) {
  return (
    <span className="typing" role="img" aria-label={`Still ${label}`}>
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * Counts down from the server's `remainingMs` on this device's clock, and
 * calls `onSecond` each time the whole second changes.
 */
function useCountdown(remainingMs: number | undefined, paused: boolean | undefined, onSecond?: (secs: number) => void): number | undefined {
  const [left, setLeft] = useState(remainingMs);
  const base = useRef({ at: performance.now(), ms: remainingMs });
  const latest = useRef(onSecond);
  latest.current = onSecond;
  useEffect(() => {
    base.current = { at: performance.now(), ms: remainingMs };
    setLeft(remainingMs);
  }, [remainingMs]);
  useEffect(() => {
    if (paused || remainingMs === undefined) return;
    let lastWhole = Math.ceil(remainingMs / 1000);
    const id = setInterval(() => {
      const ms = Math.max(0, (base.current.ms ?? 0) - (performance.now() - base.current.at));
      setLeft(ms);
      const whole = Math.ceil(ms / 1000);
      if (whole !== lastWhole) latest.current?.(whole);
      lastWhole = whole;
    }, 200);
    return () => clearInterval(id);
  }, [paused, remainingMs]);
  return left;
}

/** How long the current clock runs in total, for the ring and the bar. */
export const clockTotal = (kind?: string) => (kind === "grace" ? 15_000 : 30_000);

export function TimerRing({
  remainingMs,
  totalMs = 30_000,
  paused,
  big,
}: {
  remainingMs?: number;
  totalMs?: number;
  paused?: boolean;
  /** The TV's clock, readable from the sofa. */
  big?: boolean;
}) {
  const left = useCountdown(remainingMs, paused, (whole) => {
    if (whole <= 10 && whole > 0) sfx.tick();
  });
  if (left === undefined) return null;
  const secs = Math.ceil(left / 1000);
  const r = 30;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / totalMs));
  return (
    <div
      className={`timer${big ? " is-big" : ""}${secs <= 10 ? " is-urgent" : ""}${paused ? " is-paused" : ""}`}
      role="timer"
      aria-label={paused ? "Clock paused" : `${secs} seconds left`}
    >
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r={r} className="timer-track" />
        <circle cx="36" cy="36" r={r} className="timer-left" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="timer-secs">{paused ? <Icon name="pause" size={big ? 32 : 22} filled label="Paused" /> : secs}</span>
    </div>
  );
}

/** The phone's clock: a thin bar under the title that empties, red for the last ten seconds. */
export function TimerBar({ remainingMs, totalMs = 30_000, paused }: { remainingMs?: number; totalMs?: number; paused?: boolean }) {
  const left = useCountdown(remainingMs, paused);
  if (left === undefined) return null;
  const secs = Math.ceil(left / 1000);
  const frac = Math.max(0, Math.min(1, left / totalMs));
  return (
    <div className={`timer-bar${secs <= 10 ? " is-urgent" : ""}`} role="timer" aria-label={paused ? "Clock paused" : `${secs} seconds left`}>
      <span className="timer-bar-track" aria-hidden="true">
        <span className="timer-bar-fill" style={{ transform: `scaleX(${frac})` }} />
      </span>
      <span className="timer-bar-secs" aria-hidden="true">
        {paused ? "Paused" : `${secs}s`}
      </span>
    </div>
  );
}

/** Which turn this is, as a row of segments: done, now and still to come. */
export function TurnProgress({ index, count, noun = "Turn" }: { index: number; count: number; noun?: string }) {
  return (
    <div className="turn-progress">
      <span className="turn-progress-label">
        {noun} {Math.min(index + 1, count)} of {count}
      </span>
      <ol className="turn-dots" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={i < index ? "is-done" : i === index ? "is-now" : undefined} />
        ))}
      </ol>
    </div>
  );
}

// ── Reveal ──────────────────────────────────────────────────────────────

export const STEP_MS = 1_600;
/** The board sits wrapped for this long before the first mark lands. */
export const LEAD_MS = 700;
/** Gifts nobody picked or ranked come unwrapped this long after the last mark. */
const REST_MS = 1_400;

const STEP_TITLES = { coal: "Coal", miss: "Missed", third: "3rd choice", second: "2nd choice", first: "1st choice" } as const;

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * The reveal: everyone's stickers and Tinsel's seal land on the page, then the
 * giftee's marks appear worst to best (coal, misses, 3rd, 2nd, 1st), one step
 * every 1.6 s, with a running list beside the page.
 */
export function RevealTheatre({
  view,
  names,
  mySeatId,
  onDone,
  title,
  meta,
}: {
  view: ViewState;
  names: Map<string, Seat>;
  mySeatId?: string;
  onDone?: () => void;
  title?: ReactNode;
  meta?: ReactNode;
}) {
  const turn = view.turn!;
  const reveal = turn.reveal!;
  const total = reveal.steps.length;
  const elapsed = view.phaseElapsedMs;
  const startShown = elapsed < LEAD_MS ? 0 : Math.min(total, Math.floor((elapsed - LEAD_MS) / STEP_MS) + 1);
  const [shown, setShown] = useState(startShown);
  const [restOpen, setRestOpen] = useState(elapsed > LEAD_MS + total * STEP_MS);
  const [verified, setVerified] = useState<boolean>();
  const doneRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const key = `${turn.index}`;
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);

  useEffect(() => {
    setShown(startShown);
    setRestOpen(elapsed > LEAD_MS + total * STEP_MS);
    doneRef.current = false;
    // Bring the wrapped board into view: after locking in, the page is often scrolled down to the button.
    const board = boardRef.current;
    if (board && board.getBoundingClientRect().top < 0) {
      board.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [key]);

  useEffect(() => {
    if (shown >= total) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? LEAD_MS : STEP_MS);
    return () => clearTimeout(id);
  }, [shown, total]);

  useEffect(() => {
    if (shown < total || restOpen) return;
    const id = setTimeout(() => setRestOpen(true), REST_MS);
    return () => clearTimeout(id);
  }, [shown, total, restOpen]);

  useEffect(() => {
    const step = reveal.steps[shown - 1];
    if (!step) return;
    sfx.rustle();
    if (step.kind === "coal") sfx.thud();
    else if (step.kind === "miss") sfx.whoosh();
    else sfx.chime(step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3);
    if (mySeatId && step.pickers.includes(mySeatId)) buzz(step.kind === "coal" ? "coal" : step.kind === "miss" ? "tap" : "win");
    // A human guessed the giftee's favourite: the one moment worth confetti.
    if (step.kind === "first" && step.pickers.some((id) => names.get(id)?.kind === "human")) celebrate("hit");
  }, [shown]);

  useEffect(() => {
    let alive = true;
    const { pick, salt } = reveal.elf;
    if (pick && salt && turn.elfSeal) {
      void sha256Hex(`${pick}:${salt}`).then((hash) => alive && setVerified(hash === turn.elfSeal));
    }
    return () => {
      alive = false;
    };
  }, [key]);

  const cardById = useMemo(() => new Map(turn.board.map((c) => [c.id, c])), [turn.board]);
  const elfCard = reveal.elf.pick ? cardById.get(reveal.elf.pick) : undefined;
  const allShown = shown >= total;
  const giftee = names.get(turn.gifteeId);
  const nameOf = (id: string) => (id === mySeatId ? "you" : (names.get(id)?.name ?? "someone"));
  const gifteeName = giftee?.kind === "nani" ? "Nani" : turn.gifteeId === mySeatId ? "you" : (giftee?.name ?? "them");
  const elfPoints = reveal.points["elf-tinsel"] ?? 0;

  // Marks so far, by card.
  const visible = reveal.steps.slice(0, shown);
  const marks = new Map<string, { rank?: Rank; coal?: boolean; miss?: boolean; current?: boolean }>();
  visible.forEach((step, i) => {
    for (const id of step.cardIds) {
      const m = marks.get(id) ?? {};
      if (step.kind === "coal") m.coal = true;
      else if (step.kind === "miss") m.miss = true;
      else m.rank = step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3;
      if (i === visible.length - 1) m.current = true;
      marks.set(id, m);
    }
  });
  const pickersByCard = new Map<string, string[]>();
  for (const [seatId, cardId] of Object.entries(reveal.picks)) {
    if (names.get(seatId)?.kind === "tinsel") continue;
    pickersByCard.set(cardId, [...(pickersByCard.get(cardId) ?? []), seatId]);
  }

  return (
    <div className="reveal" ref={boardRef}>
      <CatalogPage title={title} meta={meta} className="is-reveal">
        <div className="board" role="list" aria-label="The board, as revealed so far">
          {turn.board.map((card, i) => {
            const m = marks.get(card.id) ?? {};
            const pickers = pickersByCard.get(card.id) ?? [];
            const elfHere = reveal.elf.pick === card.id;
            return (
              <GiftTile
                key={card.id}
                card={card}
                letter={LETTERS[i]}
                coal={m.coal}
                miss={m.miss}
                selected={!!m.rank}
                current={m.current}
                wrap={{ open: marks.has(card.id) || restOpen, look: i, big: m.rank === 1 }}
                dimmed={allShown && restOpen && !m.rank && !m.coal && !m.miss}
                listItem
                note={
                  [
                    m.rank ? `${RANK_WORDS[m.rank]} choice` : m.coal ? "coal" : m.miss ? "not in the top three" : undefined,
                    pickers.length ? `picked by ${joinNames(pickers.map(nameOf))}` : undefined,
                    elfHere ? "Tinsel's guess" : undefined,
                  ]
                    .filter(Boolean)
                    .join(", ") || undefined
                }
                marks={m.rank ? <RankMark rank={m.rank} /> : m.coal ? <CoalMark /> : undefined}
                dots={
                  pickers.length > 0 || elfHere ? (
                    <>
                      {pickers.map((id) => {
                        const seat = names.get(id);
                        return seat ? <PlayerDot key={id} seat={seat} colors={colors} label={`${seat.name}'s pick`} /> : null;
                      })}
                      {elfHere && <TinselSeal chip title="Tinsel's guess" />}
                    </>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      </CatalogPage>

      <div className="reveal-side">
        <Spotlight
          step={visible[visible.length - 1]}
          index={shown}
          total={total}
          cardById={cardById}
          seatOf={(id) => names.get(id)}
          nameOf={nameOf}
          colors={colors}
          gifteeName={gifteeName}
        />
        <ol className="reveal-list" aria-live="polite">
          {visible.map((step, i) => {
            const cards = step.cardIds.map((id) => cardById.get(id)).filter(Boolean) as Card[];
            const who = step.pickers.map(nameOf);
            const scored = step.pickers.length > 0 && step.kind !== "miss";
            return (
              <li key={i} className={`reveal-step k-${step.kind}${i === visible.length - 1 ? " is-current" : ""}`}>
                <span className="reveal-mark">
                  {step.kind === "coal" ? (
                    <RankBadge rank="coal" />
                  ) : step.kind === "miss" ? (
                    <span className="rank-badge miss" role="img" aria-label="Missed">
                      <Icon name="miss" size={18} />
                    </span>
                  ) : (
                    <RankBadge rank={step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3} />
                  )}
                </span>
                <span className="reveal-text">
                  <span className="reveal-title">
                    {STEP_TITLES[step.kind]}: {cards.map((c) => c.name).join(", ")}
                  </span>
                  <span className="reveal-who">
                    {step.pickers.length === 0
                      ? step.kind === "coal"
                        ? "Nobody fell for it."
                        : step.kind === "miss"
                          ? ""
                          : "Nobody guessed this one."
                      : step.kind === "miss"
                        ? `${cap(joinNames(who))} guessed ${cards.length === 1 ? "it" : "these"}.`
                        : `${cap(joinNames(who))} picked it.`}
                  </span>
                </span>
                {scored && (
                  <span className={`points ${step.points < 0 ? "is-minus" : "is-plus"}`}>
                    {step.points > 0 ? `+${step.points}` : `−${Math.abs(step.points)}`}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {!allShown && <p className="reveal-pending">Next mark in a moment…</p>}
        {allShown && elfCard && (
          <section className="tinsel-card">
            <TinselSeal size={48} />
            <div>
              <p className="tinsel-guess">
                Tinsel guessed{" "}
                <DecryptedText
                  text={elfCard.name}
                  animateOn="view"
                  sequential
                  revealDirection="start"
                  speed={28}
                  characters="0123456789abcdef"
                  className="decrypted"
                  encryptedClassName="encrypted"
                />{" "}
                for {gifteeName}
                {elfPoints ? (
                  <span className={`points ${elfPoints < 0 ? "is-minus" : "is-plus"}`}>
                    {elfPoints > 0 ? `+${elfPoints}` : `−${Math.abs(elfPoints)}`}
                  </span>
                ) : (
                  <span className="no-points">, no points</span>
                )}
              </p>
              {reveal.elf.read && <p className="tinsel-read">“{reveal.elf.read}”</p>}
              <SealChip seal={turn.elfSeal} verified={verified} />
              {verified && (
                <p className="fine">
                  This fingerprint was on screen before anyone's pick was revealed, and it matches. Tinsel couldn't change its guess.
                </p>
              )}
              {reveal.elfBeaters.length > 0 && <p className="beat">Beat the Elf: {joinNames(reveal.elfBeaters.map(nameOf))}, +1</p>}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/**
 * The mark that just landed, large: what it was, the gift, who guessed it and
 * the points. The list below keeps the whole story; this is what the room reads.
 * Hidden from screen readers, because the list announces the same step.
 */
function Spotlight({
  step,
  index,
  total,
  cardById,
  seatOf,
  nameOf,
  colors,
  gifteeName,
}: {
  step?: RevealStep;
  index: number;
  total: number;
  cardById: Map<string, Card>;
  seatOf: (id: string) => Seat | undefined;
  nameOf: (id: string) => string;
  colors: Map<string, AvatarColor>;
  gifteeName: string;
}) {
  if (!step) {
    return (
      <div className="spotlight is-waiting" aria-hidden="true">
        <span className="spotlight-badge">
          <Icon name="gift" size={28} />
        </span>
        <span className="spotlight-text">
          <span className="spotlight-kicker">The reveal</span>
          <span className="spotlight-name">Unwrapping {gifteeName === "you" ? "your" : `${gifteeName}'s`} ranking, worst first</span>
        </span>
      </div>
    );
  }
  const cards = step.cardIds.map((id) => cardById.get(id)).filter(Boolean) as Card[];
  const first = cards[0];
  const scored = step.pickers.length > 0 && step.kind !== "miss";
  const who =
    step.pickers.length === 0
      ? step.kind === "coal"
        ? "Nobody fell for it"
        : step.kind === "miss"
          ? "Nobody picked these"
          : "Nobody guessed this one"
      : `${cap(joinNames(step.pickers.map(nameOf)))} ${step.kind === "miss" ? "guessed" : "picked"} ${cards.length > 1 ? "these" : "it"}`;
  return (
    <div className={`spotlight k-${step.kind}`} key={index} aria-hidden="true">
      <span className="spotlight-photo">
        {first && <GiftPhoto card={first} sizes="120px" />}
        <span className="spotlight-badge">
          {step.kind === "coal" ? (
            <CoalGlyph size={36} />
          ) : step.kind === "miss" ? (
            <span className="miss-glyph">
              <Icon name="miss" size={18} stroke="bold" />
            </span>
          ) : (
            <RankGlyph rank={step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3} size={36} />
          )}
        </span>
      </span>
      <span className="spotlight-text">
        <span className="spotlight-kicker">
          {STEP_TITLES[step.kind]}
          <span className="spotlight-step">
            {index} of {total}
          </span>
        </span>
        <span className="spotlight-name">{cards.map((c) => c.name).join(", ")}</span>
        <span className="spotlight-who">
          {step.pickers.length > 0 && (
            <span className="spotlight-dots">
              {step.pickers.map((id) => {
                const seat = seatOf(id);
                return seat ? <Avatar key={id} seat={seat} size={24} colors={colors} /> : null;
              })}
            </span>
          )}
          {who}
        </span>
      </span>
      {scored && <span className={`points-pill${step.points < 0 ? " is-minus" : ""}`}>{step.points > 0 ? `+${step.points}` : `−${Math.abs(step.points)}`}</span>}
    </div>
  );
}

// ── Scores ──────────────────────────────────────────────────────────────

/** Turns won, humans against Tinsel: two halves of one bar that push against each other. */
export function HumansVsElf({ humans, elf, big }: { humans: number; elf: number; big?: boolean }) {
  const total = humans + elf;
  const pct = total === 0 ? 50 : (humans / total) * 100;
  const lead = humans === elf ? "Level" : humans > elf ? "Humans lead" : "Tinsel leads";
  return (
    <div className={`vs${big ? " is-big" : ""}`} role="img" aria-label={`Turns won: humans ${humans}, Tinsel ${elf}`}>
      <div className="vs-row" aria-hidden="true">
        <span className="vs-side is-humans">
          <span className="vs-label">Humans</span>
          <b>{humans}</b>
        </span>
        <span className="vs-lead">{lead}</span>
        <span className="vs-side is-elf">
          <b>{elf}</b>
          <span className="vs-label">
            Tinsel <TinselSeal size={big ? 28 : 22} />
          </span>
        </span>
      </div>
      <span className={`vs-track${total === 0 ? " is-empty" : ""}`} aria-hidden="true">
        <span className="vs-fill" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

/**
 * Everyone's points, highest first. `deltas` (this turn's points) adds a chip
 * per row and counts each score up from where it was; `bars` draws each total
 * as a bar against the leader's.
 */
export function Scoreboard({
  view,
  mySeatId,
  deltas,
  bars,
}: {
  view: ViewState;
  mySeatId?: string;
  deltas?: ReadonlyMap<string, number>;
  bars?: boolean;
}) {
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  const rows = view.seats
    .filter((s) => s.kind !== "nani")
    .map((s) => ({ seat: s, pts: view.scores[s.id] ?? 0, delta: deltas?.get(s.id) ?? 0 }))
    .sort((a, b) => b.pts - a.pts);
  const top = Math.max(1, ...rows.map((r) => r.pts));
  // Scores start where they were before this turn, then count up once the board is on screen.
  const [settled, setSettled] = useState(!deltas);
  useEffect(() => {
    if (settled) return;
    const id = setTimeout(() => setSettled(true), 450);
    return () => clearTimeout(id);
  }, [settled]);
  return (
    <ol className={`scoreboard${bars ? " has-bars" : ""}`} aria-label="Scores">
      {rows.map(({ seat, pts, delta }, i) => (
        <li key={seat.id} className={`${seat.id === mySeatId ? "is-you" : ""}${i === 0 && pts > 0 ? " is-top" : ""}`.trim() || undefined}>
          <span className="score-pos">{i + 1}</span>
          <Avatar seat={seat} size={bars ? 40 : 30} colors={colors} />
          <span className="score-name">
            <span className="score-name-text">{seat.id === mySeatId ? <YouMark>{seat.name} (you)</YouMark> : seat.name}</span>
            {seat.kind !== "human" && <small>{seat.kind === "tinsel" ? "the AI elf" : "helper elf"}</small>}
            {bars && (
              <span className="score-bar" aria-hidden="true">
                <span className={`score-bar-fill${seat.kind === "tinsel" ? " is-tinsel" : ""}`} style={{ width: `${((settled ? pts : pts - delta) / top) * 100}%` }} />
              </span>
            )}
          </span>
          {deltas && (
            <span className={`delta${delta > 0 ? " is-plus" : delta < 0 ? " is-minus" : ""}`}>
              {delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : "±0"}
            </span>
          )}
          <span className="score-pts">
            <Counter value={settled ? pts : pts - delta} fontSize={bars ? 28 : 22} textColor="currentColor" tabular motionBlur={false} fontWeight={800} intro={false} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Each seat's points from the turn just revealed, the Beat-the-Elf bonus included. */
export function turnDeltas(view: ViewState): ReadonlyMap<string, number> | undefined {
  const reveal = view.turn?.reveal;
  if (!reveal) return undefined;
  // A Map, not an object keyed by seat id: ids come over the socket.
  return new Map(view.seats.map((seat) => [seat.id, (reveal.points[seat.id] ?? 0) + (reveal.elfBeaters.includes(seat.id) ? 1 : 0)]));
}

/** The finale's top three on steps: 2nd, 1st, 3rd, the way a podium stands. */
export function Podium({ view }: { view: ViewState }) {
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  const rows = view.seats
    .filter((s) => s.kind !== "nani")
    .map((s) => ({ seat: s, pts: view.scores[s.id] ?? 0 }))
    .sort((a, b) => b.pts - a.pts)
    .slice(0, 3);
  const order = [rows[1], rows[0], rows[2]];
  return (
    <ol className="podium" aria-label="Top three">
      {order.map((row, i) => {
        if (!row) return <li key={i} className="podium-empty" aria-hidden="true" />;
        const place = i === 1 ? 1 : i === 0 ? 2 : 3;
        return (
          <li key={row.seat.id} className={`podium-step p${place}`} style={{ order: i }} value={place}>
            <Avatar seat={row.seat} size={place === 1 ? 88 : 64} colors={colors} />
            <span className="podium-name">{row.seat.name}</span>
            <span className="podium-pts">
              {row.pts} {row.pts === 1 ? "point" : "points"}
            </span>
            <span className="podium-block" aria-hidden="true">
              {place}
            </span>
            <span className="sr-only">Place {place}</span>
          </li>
        );
      })}
    </ol>
  );
}

// ── Misc ────────────────────────────────────────────────────────────────

export function QR({ text }: { text: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    const dark = cssColor("var(--color-ink)");
    void QRCode.toString(text, { type: "svg", margin: 0, color: { dark, light: "#ffffff" }, errorCorrectionLevel: "M" }).then(setSvg);
  }, [text]);
  return <div className="qr" role="img" aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/**
 * The game moved to another tab or device (close code 4001). Nothing is lost
 * and nothing is cleared: "Play here instead" takes the seat back.
 */
export function ElsewhereNotice({ onTakeOver }: { onTakeOver: () => void }) {
  return (
    <section className="page notice">
      <h1>Open in another tab</h1>
      <p className="dim">This game is playing in another tab or on another device. You can carry on there, or move it back here.</p>
      <button type="button" className="btn btn-primary" onClick={onTakeOver}>
        Play here instead
      </button>
    </section>
  );
}

export function ConnectionBanner({
  status,
  restartedAt,
  restored,
  onResume,
}: {
  status: string;
  restartedAt?: number;
  restored?: ViewState["restored"];
  /** Reconnects a game the server paused while it was quiet. */
  onResume?: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (status === "restarting") {
    return (
      <div className="banner" role="status">
        <StatusMark status="running" size={20} color="var(--color-ink)" label={null} /> Moving your game to a fresh server. Hold tight.
      </div>
    );
  }
  if (status === "resting") {
    return (
      <div className="banner banner-resting" role="status">
        <Icon name="pause" size={20} />
        <span className="banner-text">Paused while nobody was playing, so the server could rest.</span>
        {onResume && (
          <button type="button" className="btn btn-small" onClick={onResume}>
            <Icon name="play" size={16} /> Resume
          </button>
        )}
      </div>
    );
  }
  if (status === "offline") {
    return (
      <div className="banner banner-resting" role="alert">
        <Icon name="warning" size={20} />
        <span className="banner-text">Lost the connection to the game. Your seat is kept for a while.</span>
        {onResume && (
          <button type="button" className="btn btn-small" onClick={onResume}>
            <Icon name="restart" size={16} /> Try again
          </button>
        )}
      </div>
    );
  }
  if (status === "reconnecting") {
    return (
      <div className="banner" role="status">
        <StatusMark status="running" size={20} color="var(--color-ink)" label={null} /> Reconnecting…
      </div>
    );
  }
  if (restartedAt && now - restartedAt < 6_000 && restored) {
    return (
      <div className="banner" role="status">
        <Icon name="verified" size={20} /> Back. Your game survived a server {restored.reason === "drill" ? "restart drill" : "restart"}.
      </div>
    );
  }
  return null;
}
