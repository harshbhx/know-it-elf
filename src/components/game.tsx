import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { Icon } from "./Icon.tsx";
import {
  CoalCross,
  CoalGlyph,
  FoilSeal,
  Highlight,
  LoopGlyph,
  RankLoop,
  RANK_WORDS,
  Sticker,
  StickerSlot,
  stickerColors,
  stickerFor,
  type Rank,
  type StickerColor,
} from "./Marks.tsx";
import { CatalogPage, GiftTile, LETTERS, RankBadge, cssColor } from "./ui.tsx";
import ClickSpark from "./bits/ClickSpark.tsx";
import Counter from "./bits/Counter.tsx";
import DecryptedText from "./bits/DecryptedText.tsx";
import StatusMark from "./bits/StatusMark.tsx";
import type { Card, Seat, ViewState } from "../../shared/types.ts";
import { Avatar } from "../art/Art.tsx";
import { sfx, unlockAudio } from "../lib/sound.ts";
import { sha256Hex } from "../lib/hash.ts";
import { celebrate } from "../lib/celebrate.ts";

// The game's pieces: boards to mark, the reveal, scores and the connection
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

/** The giftee's page: circle 1st, 2nd and 3rd; optionally cross out one as coal. */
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
  useEffect(() => {
    setOrder([]);
    setCoal(undefined);
    setCoalMode(false);
  }, [board.map((c) => c.id).join()]);

  const tap = (id: string) => {
    unlockAudio();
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

  const ready = order.length === 3;
  const hint = coalMode
    ? "Tap the gift you'd hate to get. It gets crossed out as coal."
    : order.length < 3
      ? `Circle your ${RANK_WORDS[(order.length + 1) as Rank]} choice.`
      : coal
        ? "All marked. Seal it when you're happy."
        : "Top three circled. You can cross out one gift as coal, then seal it.";
  return (
    <div className="play">
      <CatalogPage title={title} meta={meta}>
        <p className="hint" role="status" aria-live="polite">
          {coalMode ? <CoalGlyph size={22} /> : <LoopGlyph size={24} seed={`hint-${order.length}`} />}
          {hint}
        </p>
        <Sparked color={coalMode ? "var(--color-charcoal)" : "var(--color-marker)"}>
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
                  marks={rank >= 0 ? <RankLoop seed={card.id} rank={(rank + 1) as Rank} /> : isCoal ? <CoalCross seed={card.id} /> : undefined}
                  label={`${LETTERS[i]}: ${card.name}${rank >= 0 ? `, circled ${RANK_WORDS[(rank + 1) as Rank]}` : isCoal ? ", crossed out as coal" : ""}`}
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
            <CoalGlyph size={18} /> {coal ? "Change coal" : "Mark coal (optional)"}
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
          disabled={!ready || disabled}
          onClick={() => {
            sfx.rustle();
            onSeal({ first: order[0]!, second: order[1]!, third: order[2]!, ...(coal ? { coal } : {}) });
          }}
        >
          <Icon name="seal" /> Seal my ranking
        </button>
      </div>
    </div>
  );
}

/** A guesser's page: stick your dot on the one gift you'd give. */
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
  colors?: Map<string, StickerColor>;
  title?: ReactNode;
  meta?: ReactNode;
}) {
  const [choice, setChoice] = useState<string>();
  useEffect(() => setChoice(undefined), [board.map((c) => c.id).join()]);
  const seat = me ?? { id: "you", kind: "human" as const, name: "You", connected: true, joinedAt: 0 };
  const color = stickerFor(seat, colors).bg;
  return (
    <div className="play">
      <CatalogPage title={title} meta={meta}>
        <p className="hint" role="status" aria-live="polite">
          <Sticker seat={seat} colors={colors} size={22} tilt={false} />
          {choice ? "Happy with it? Seal it before the clock runs out." : "Stick your dot on the one gift you'd give."}
        </p>
        <Sparked color={color}>
          <div className="board" role="group" aria-label="Gifts">
            {board.map((card, i) => (
              <GiftTile
                key={card.id}
                card={card}
                letter={LETTERS[i]}
                onSelect={() => {
                  unlockAudio();
                  setChoice(card.id);
                }}
                selected={choice === card.id}
                disabled={disabled}
                marks={
                  choice === card.id ? (
                    <span className="stickers">
                      <Sticker seat={seat} colors={colors} />
                    </span>
                  ) : undefined
                }
                label={`${LETTERS[i]}: ${card.name}${choice === card.id ? ", your pick" : ""}`}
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
          disabled={!choice || disabled}
          onClick={() => {
            sfx.rustle();
            onSeal(choice!);
          }}
        >
          <Icon name="seal" /> Seal my pick
        </button>
      </div>
    </div>
  );
}

// ── Seal, notebook, who has sealed, timer ───────────────────────────────

/** Tinsel's foil chip: the hash on screen before anyone's pick is revealed, then the check. */
export function SealChip({ seal, verified }: { seal?: string; verified?: boolean }) {
  if (!seal) {
    return (
      <span className="seal-chip is-waiting" aria-live="polite">
        <FoilSeal size={30} />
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
          color="var(--color-ok)"
          doneColor="var(--color-ok)"
          errorColor="var(--color-marker-deep)"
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
      <FoilSeal size={30} stamp />
      <span>
        Tinsel sealed a guess <code>{seal.slice(0, 8)}</code>
      </span>
    </span>
  );
}

/** What Tinsel has learned, handwritten on a lined page. */
export function Notebook({ lines, title = "Tinsel's notes" }: { lines: string[]; title?: string }) {
  const seen = useRef(new Set<string>());
  const fresh = lines.filter((l) => !seen.current.has(l));
  useEffect(() => {
    for (const l of lines) seen.current.add(l);
  }, [lines.join("|")]);
  return (
    <section className="notebook" aria-live="polite">
      <h3>
        <FoilSeal size={26} /> {title}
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

/** Who has sealed: a sticker for everyone who's locked in, an empty spot for everyone else. */
export function WhoSealed({ view, names }: { view: ViewState; names: Map<string, Seat> }) {
  const turn = view.turn;
  const colors = useMemo(() => stickerColors(view.seats), [view.seats]);
  if (!turn) return null;
  const guessers = view.seats.filter(
    (s) => s.id !== turn.gifteeId && s.kind !== "nani" && (s.kind === "human" || s.kind === "tinsel" || turn.locked.includes(s.id)),
  );
  const giftee = names.get(turn.gifteeId);
  const gifteeDone = turn.locked.includes(turn.gifteeId);
  return (
    <ul className="who-sealed" aria-label="Who has sealed">
      {giftee && giftee.kind === "human" && (
        <li className={gifteeDone ? "is-done" : undefined}>
          <span className="who-mark">{gifteeDone ? <RankBadge rank={1} seed="who" /> : <LoopGlyph size={30} seed="who-wait" />}</span>
          <span>
            {giftee.name}
            <small>{gifteeDone ? "ranked" : "circling…"}</small>
          </span>
        </li>
      )}
      {guessers.map((seat) => {
        const sealed = turn.locked.includes(seat.id) || (seat.kind === "tinsel" && !!turn.elfSeal);
        return (
          <li key={seat.id} className={sealed ? "is-done" : undefined}>
            <span className="who-mark">{sealed ? <Avatar seat={seat} size={32} colors={colors} /> : <StickerSlot size={32} />}</span>
            <span>
              {seat.name}
              <small>{sealed ? "sealed" : !seat.connected && seat.kind === "human" ? "away" : "picking…"}</small>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function TimerRing({ remainingMs, totalMs = 30_000, paused }: { remainingMs?: number; totalMs?: number; paused?: boolean }) {
  const [left, setLeft] = useState(remainingMs);
  const base = useRef({ at: performance.now(), ms: remainingMs });
  useEffect(() => {
    base.current = { at: performance.now(), ms: remainingMs };
    setLeft(remainingMs);
  }, [remainingMs]);
  useEffect(() => {
    if (paused || remainingMs === undefined) return;
    let lastWhole = Math.ceil((remainingMs ?? 0) / 1000);
    const id = setInterval(() => {
      const ms = Math.max(0, (base.current.ms ?? 0) - (performance.now() - base.current.at));
      setLeft(ms);
      const whole = Math.ceil(ms / 1000);
      if (whole !== lastWhole && whole <= 10 && whole > 0) sfx.tick();
      lastWhole = whole;
    }, 200);
    return () => clearInterval(id);
  }, [paused, remainingMs]);
  if (left === undefined) return null;
  const secs = Math.ceil(left / 1000);
  const r = 30;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / totalMs));
  return (
    <div className={`timer${secs <= 10 ? " is-urgent" : ""}`} role="timer" aria-label={paused ? "Clock paused" : `${secs} seconds left`}>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r={r} className="timer-track" />
        <circle cx="36" cy="36" r={r} className="timer-left" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="timer-secs">{paused ? <Icon name="pause" size={22} filled label="Paused" /> : secs}</span>
    </div>
  );
}

// ── Reveal ──────────────────────────────────────────────────────────────

export const STEP_MS = 1_600;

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
  const startShown = Math.min(total, Math.floor(view.phaseElapsedMs / STEP_MS) + 1);
  const [shown, setShown] = useState(startShown);
  const [verified, setVerified] = useState<boolean>();
  const doneRef = useRef(false);
  const key = `${turn.index}`;
  const colors = useMemo(() => stickerColors(view.seats), [view.seats]);

  useEffect(() => {
    setShown(startShown);
    doneRef.current = false;
  }, [key]);

  useEffect(() => {
    if (shown >= total) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }
    const id = setTimeout(() => setShown((n) => n + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [shown, total]);

  useEffect(() => {
    const step = reveal.steps[shown - 1];
    if (!step) return;
    if (step.kind === "coal") sfx.thud();
    else if (step.kind === "miss") sfx.whoosh();
    else sfx.chime(step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3);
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
    <div className="reveal" aria-live="polite">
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
                dimmed={allShown && !m.rank && !m.coal && !m.miss}
                label={`${LETTERS[i]}: ${card.name}${m.rank ? `, ${RANK_WORDS[m.rank]} choice` : m.coal ? ", coal" : ""}${pickers.length ? `, picked by ${joinNames(pickers.map(nameOf))}` : ""}${elfHere ? ", Tinsel's guess" : ""}`}
                marks={
                  <>
                    {m.rank && <RankLoop seed={card.id} rank={m.rank} />}
                    {m.coal && <CoalCross seed={card.id} />}
                    {(pickers.length > 0 || elfHere) && (
                      <span className="stickers">
                        {elfHere && <FoilSeal size={40} stamp title="Tinsel's guess" />}
                        {pickers.map((id) => {
                          const seat = names.get(id);
                          return seat ? <Sticker key={id} seat={seat} colors={colors} label={`${seat.name}'s pick`} /> : null;
                        })}
                      </span>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      </CatalogPage>

      <div className="reveal-side">
        <ol className="reveal-list">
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
                    <RankBadge rank={step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3} seed={`list-${i}`} />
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
            <FoilSeal size={56} stamp />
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

// ── Scores ──────────────────────────────────────────────────────────────

export function HumansVsElf({ humans, elf }: { humans: number; elf: number }) {
  const total = humans + elf;
  const pct = total === 0 ? 50 : (humans / total) * 100;
  return (
    <div className="vs" role="img" aria-label={`Turns won: humans ${humans}, elf ${elf}`}>
      <span className="vs-side">
        Humans <b>{humans}</b>
      </span>
      <span className="vs-track" aria-hidden="true">
        <span className="vs-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="vs-side">
        <b>{elf}</b> Tinsel <FoilSeal size={24} />
      </span>
    </div>
  );
}

export function Scoreboard({ view, mySeatId }: { view: ViewState; mySeatId?: string }) {
  const colors = useMemo(() => stickerColors(view.seats), [view.seats]);
  const rows = view.seats
    .filter((s) => s.kind !== "nani")
    .map((s) => ({ seat: s, pts: view.scores[s.id] ?? 0 }))
    .sort((a, b) => b.pts - a.pts);
  return (
    <ol className="scoreboard" aria-label="Scores">
      {rows.map(({ seat, pts }, i) => (
        <li key={seat.id} className={seat.id === mySeatId ? "is-you" : undefined}>
          <span className="score-pos">{i + 1}</span>
          <Avatar seat={seat} size={30} colors={colors} />
          <span className="score-name">
            {seat.id === mySeatId ? <Highlight wipe>{seat.name} (you)</Highlight> : seat.name}
            {seat.kind !== "human" && <small>{seat.kind === "tinsel" ? "the AI elf" : "helper elf"}</small>}
          </span>
          <span className="score-pts">
            <Counter value={pts} fontSize={22} textColor="currentColor" tabular motionBlur={false} fontWeight={800} />
          </span>
        </li>
      ))}
    </ol>
  );
}

// ── Misc ────────────────────────────────────────────────────────────────

export function QR({ text }: { text: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    const dark = cssColor("var(--color-fir-deep)");
    void QRCode.toString(text, { type: "svg", margin: 0, color: { dark, light: "#ffffff" }, errorCorrectionLevel: "M" }).then(setSvg);
  }, [text]);
  return <div className="qr" role="img" aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function ConnectionBanner({ status, restartedAt, restored }: { status: string; restartedAt?: number; restored?: ViewState["restored"] }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (status === "restarting") {
    return (
      <div className="banner" role="status">
        <StatusMark status="running" size={20} color="var(--color-fir-deep)" label={null} /> Moving your game to a fresh server. Hold tight.
      </div>
    );
  }
  if (status === "reconnecting") {
    return (
      <div className="banner" role="status">
        <StatusMark status="running" size={20} color="var(--color-fir-deep)" label={null} /> Reconnecting…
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
