import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { Gift } from "@phosphor-icons/react";
import { Icon } from "./Icon.tsx";
import type { Card, Seat, ViewState } from "../../shared/types.ts";
import { Avatar, Coal, ElfAvatar, Envelope, Logo, SealIcon, Wordmark } from "../art/Art.tsx";
import { GIFT_ICONS } from "../lib/icons.generated.tsx";
import { SLOT_NAMES } from "../lib/format.ts";
import { onLinkClick } from "../lib/router.ts";
import { isMuted, onMuteChange, setMuted, sfx, unlockAudio } from "../lib/sound.ts";
import { sha256Hex } from "../lib/hash.ts";
import { celebrate } from "../lib/celebrate.ts";

// ── Shell ───────────────────────────────────────────────────────────────

export function Shell({ children, wide, current }: { children: ReactNode; wide?: boolean; current?: string }) {
  return (
    <div className="shell">
      <header className="topbar">
        <a href="/" className="brand" onClick={onLinkClick} aria-label="Know-It-Elf home">
          <Logo size={38} />
          <Wordmark />
        </a>
        <nav aria-label="Main">
          <a className="navlink" href="/how" onClick={onLinkClick} aria-current={current === "how" ? "page" : undefined}>
            How it works
          </a>
          <MuteButton />
        </nav>
      </header>
      <main className={wide ? "wide" : undefined}>{children}</main>
      <footer className="footer">
        Made for Netlify Unwrapped 2026 · runs on <a href="/how" onClick={onLinkClick}>Netlify Server</a> · no accounts, no ads, no tracking ·{" "}
        <a href="/how#privacy" onClick={onLinkClick}>privacy</a>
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
      title={muted ? "Sound off" : "Sound on"}
    >
      <Icon name={muted ? "muted" : "sound"} />
    </button>
  );
}

// ── Gifts ───────────────────────────────────────────────────────────────

export function GiftIcon({ card, size = 62 }: { card: Pick<Card, "icon" | "slot">; size?: number }) {
  const Glyph = GIFT_ICONS[card.icon] ?? Gift;
  return (
    <span className={`gift-icon slot-${card.slot}`} style={{ width: size, height: size }} aria-hidden="true">
      <Glyph size={size * 0.52} weight="duotone" />
    </span>
  );
}

export function RankBadge({ rank }: { rank: 1 | 2 | 3 | "coal" }) {
  if (rank === "coal") {
    return (
      <span className="rank-badge coal" aria-label="Coal">
        <Coal size={22} />
      </span>
    );
  }
  const label = rank === 1 ? "1st" : rank === 2 ? "2nd" : "3rd";
  return (
    <span className={`rank-badge r${rank}`} aria-label={label} title={label}>
      {rank}
    </span>
  );
}

export function GiftCard({
  card,
  onSelect,
  badge,
  selected,
  coal,
  dimmed,
  mine,
  big,
  disabled,
  label,
}: {
  card: Card;
  onSelect?: () => void;
  badge?: ReactNode;
  selected?: boolean;
  coal?: boolean;
  dimmed?: boolean;
  mine?: boolean;
  big?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const className = ["gift", selected && "is-selected", coal && "is-coal", dimmed && "is-dimmed", mine && "is-mine", big && "big"]
    .filter(Boolean)
    .join(" ");
  const body = (
    <>
      <GiftIcon card={card} size={big ? 76 : 62} />
      <span className="gift-name">{card.name}</span>
      <span className="gift-kind">{SLOT_NAMES[card.slot]}</span>
      {badge && <span className="gift-badge">{badge}</span>}
    </>
  );
  if (!onSelect) return <div className={className}>{body}</div>;
  return (
    <button type="button" className={className} onClick={onSelect} disabled={disabled} aria-pressed={selected} aria-label={label ?? card.name}>
      {body}
    </button>
  );
}

// ── Ranking and picking ─────────────────────────────────────────────────

export interface RankDraft {
  order: string[];
  coal?: string;
}

/** The giftee's board: tap 1st, 2nd and 3rd; optionally mark one coal. */
export function RankBoard({ board, onSeal, disabled }: { board: Card[]; onSeal: (draft: { first: string; second: string; third: string; coal?: string }) => void; disabled?: boolean }) {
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
  return (
    <div>
      <div className="hint-bar" role="status" aria-live="polite">
        {coalMode
          ? "Tap the gift you'd hate to get. It becomes coal."
          : order.length < 3
            ? `Tap your ${["1st", "2nd", "3rd"][order.length]} favourite.`
            : "Ranked! Optional: mark one gift as coal, then seal it."}
      </div>
      <div className="board">
        {board.map((card) => {
          const rank = order.indexOf(card.id);
          const badge = rank >= 0 ? <RankBadge rank={(rank + 1) as 1 | 2 | 3} /> : card.id === coal ? <RankBadge rank="coal" /> : undefined;
          return (
            <GiftCard
              key={card.id}
              card={card}
              onSelect={() => tap(card.id)}
              badge={badge}
              selected={rank >= 0}
              coal={card.id === coal}
              disabled={disabled}
              label={`${card.name}${rank >= 0 ? `, ranked ${rank + 1}` : card.id === coal ? ", coal" : ""}`}
            />
          );
        })}
      </div>
      <div className="toolbar">
        <div className="row">
          <button type="button" className={`btn btn-small ${coalMode ? "btn-ribbon" : "btn-ghost"}`} onClick={() => setCoalMode(!coalMode)} disabled={disabled} aria-pressed={coalMode}>
            <Coal size={22} /> {coal ? "Change coal" : "Mark coal (optional)"}
          </button>
          {(order.length > 0 || coal) && (
            <button type="button" className="btn btn-small btn-ghost" onClick={() => { setOrder([]); setCoal(undefined); }} disabled={disabled}>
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
          <SealIcon size={26} /> Seal my ranking
        </button>
      </div>
    </div>
  );
}

/** A giver's board: pick the one gift you'd give. */
export function PickBoard({ board, onSeal, disabled, compact }: { board: Card[]; onSeal: (cardId: string) => void; disabled?: boolean; compact?: boolean }) {
  const [choice, setChoice] = useState<string>();
  useEffect(() => setChoice(undefined), [board.map((c) => c.id).join()]);
  return (
    <div>
      <div className={`board${compact ? " compact" : ""}`}>
        {board.map((card) => (
          <GiftCard
            key={card.id}
            card={card}
            onSelect={() => {
              unlockAudio();
              setChoice(card.id);
            }}
            selected={choice === card.id}
            disabled={disabled}
          />
        ))}
      </div>
      <div className="toolbar">
        <span className="dim">{choice ? "Happy with it? Seal it before the timer runs out." : "Pick the one gift you'd give."}</span>
        <button
          type="button"
          className="btn btn-primary btn-big"
          disabled={!choice || disabled}
          onClick={() => {
            sfx.rustle();
            onSeal(choice!);
          }}
        >
          <SealIcon size={26} /> Seal my pick
        </button>
      </div>
    </div>
  );
}

// ── Seal, notebook, envelopes, timer ────────────────────────────────────

export function SealChip({ seal, verified }: { seal?: string; verified?: boolean }) {
  if (!seal) {
    return (
      <span className="seal-chip" aria-live="polite">
        <ElfAvatar kind="tinsel" size={30} /> <span className="dim">Tinsel is thinking…</span>
      </span>
    );
  }
  return (
    <span className={`seal-chip${verified ? " verified" : ""}`} title={`SHA-256 ${seal}`}>
      <SealIcon size={30} verified={verified} />
      <span>
        {verified ? "Seal checked" : "Tinsel sealed a guess"} <span className="mono">{seal.slice(0, 8)}…</span>
      </span>
    </span>
  );
}

export function Notebook({ lines, title = "Tinsel's notebook" }: { lines: string[]; title?: string }) {
  const seen = useRef(new Set<string>());
  const fresh = lines.filter((l) => !seen.current.has(l));
  useEffect(() => {
    for (const l of lines) seen.current.add(l);
  }, [lines.join("|")]);
  return (
    <div className="notebook" aria-live="polite">
      <h3>
        <ElfAvatar kind="tinsel" size={26} /> {title}
      </h3>
      {lines.length === 0 ? (
        <p className="empty">Blank page. Tinsel only learns from reveals.</p>
      ) : (
        <ul>
          {lines.map((line) => (
            <li key={line} className={fresh.includes(line) ? "new" : undefined}>
              {line}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Envelopes({ view, names }: { view: ViewState; names: Map<string, Seat> }) {
  const turn = view.turn;
  if (!turn) return null;
  const guessers = view.seats.filter((s) => s.id !== turn.gifteeId && (s.kind === "human" || turn.locked.includes(s.id) || s.kind === "tinsel"));
  const giftee = names.get(turn.gifteeId);
  const everyone = giftee && giftee.kind === "human" ? [giftee, ...guessers] : guessers;
  return (
    <div className="envelopes" aria-label="Who has sealed">
      {everyone.map((seat) => {
        const sealed = turn.locked.includes(seat.id) || (seat.kind === "tinsel" && !!turn.elfSeal);
        return (
          <div key={seat.id} className={`envelope${sealed ? " sealed" : ""}`}>
            <Envelope size={64} sealed={sealed} />
            <span>
              {seat.name}
              {seat.id === turn.gifteeId ? " (ranking)" : ""}
              {!seat.connected && seat.kind === "human" ? " · away" : ""}
            </span>
          </div>
        );
      })}
    </div>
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
  const r = 28;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / totalMs));
  return (
    <div className={`timer${secs <= 10 ? " urgent" : ""}`} role="timer" aria-label={`${secs} seconds left`}>
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} stroke="rgba(255,255,255,.12)" strokeWidth="6" fill="none" />
        <circle cx="32" cy="32" r={r} stroke={secs <= 10 ? "#e2445c" : "#f2c14e"} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span className="t-label">{paused ? <Icon name="pause" size={20} weight="fill" label="Paused" /> : secs}</span>
    </div>
  );
}

// ── Reveal ──────────────────────────────────────────────────────────────

export const STEP_MS = 1_600;

export function RevealTheatre({ view, names, mySeatId, onDone }: { view: ViewState; names: Map<string, Seat>; mySeatId?: string; onDone?: () => void }) {
  const turn = view.turn!;
  const reveal = turn.reveal!;
  const total = reveal.steps.length;
  const startShown = Math.min(total, Math.floor(view.phaseElapsedMs / STEP_MS) + 1);
  const [shown, setShown] = useState(startShown);
  const [verified, setVerified] = useState<boolean>();
  const doneRef = useRef(false);
  const key = `${turn.index}`;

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

  return (
    <div className="reveal-stage" aria-live="polite">
      {reveal.steps.slice(0, shown).map((step, i) => {
        const cards = step.cardIds.map((id) => cardById.get(id)).filter(Boolean) as Card[];
        const title =
          step.kind === "coal" ? "Coal" : step.kind === "miss" ? "Misses" : step.kind === "first" ? "1st choice" : step.kind === "second" ? "2nd choice" : "3rd choice";
        return (
          <div key={i} className={`reveal-step k-${step.kind}`}>
            <div>
              {step.kind === "coal" ? <RankBadge rank="coal" /> : step.kind === "miss" ? <span className="rank-badge miss" aria-label="Miss"><Icon name="miss" size={16} /></span> : <RankBadge rank={step.kind === "first" ? 1 : step.kind === "second" ? 2 : 3} />}
            </div>
            <div className="rs-what">
              {cards.slice(0, 1).map((card) => (
                <GiftIcon key={card.id} card={card} size={44} />
              ))}
              <div>
                <div className="eyebrow">{title}</div>
                <div className="rs-gift">{cards.map((c) => c.name).join(", ")}</div>
                <div className="dim" style={{ fontSize: "0.88rem" }}>
                  {step.pickers.length === 0
                    ? step.kind === "coal"
                      ? "Nobody fell for it."
                      : step.kind === "miss"
                        ? ""
                        : "Nobody guessed this one."
                    : `${step.pickers.map((id) => (id === mySeatId ? "You" : names.get(id)?.name ?? "?")).join(", ")}`}
                </div>
              </div>
            </div>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <div className="rs-pickers">
                {step.pickers.map((id) => {
                  const seat = names.get(id);
                  return seat ? <Avatar key={id} seat={seat} size={34} /> : null;
                })}
              </div>
              {step.pickers.length > 0 && step.kind !== "miss" && (
                <span className={`points ${step.points < 0 ? "neg" : "pos"}`}>{step.points > 0 ? `+${step.points}` : step.points}</span>
              )}
            </div>
          </div>
        );
      })}
      {!allShown && (
        <div className="pending-box dim" aria-hidden="true">
          Unwrapping…
        </div>
      )}
      {allShown && elfCard && (
        <div className="panel pine" style={{ padding: 18 }}>
          <div className="spread">
            <div className="row">
              <ElfAvatar kind="tinsel" size={52} />
              <div>
                <div className="eyebrow">Tinsel {reveal.elf.source === "ai" ? "(AI)" : ""}</div>
                <div style={{ fontWeight: 800 }}>“{reveal.elf.read}”</div>
                <div className="dim" style={{ fontSize: "0.9rem" }}>
                  Guessed <b>{elfCard.name}</b> for {giftee?.kind === "nani" ? "Nani" : turn.gifteeId === mySeatId ? "you" : giftee?.name}
                  {reveal.points["elf-tinsel"] !== undefined ? ` · ${reveal.points["elf-tinsel"] > 0 ? "+" : ""}${reveal.points["elf-tinsel"]}` : ""}
                </div>
              </div>
            </div>
            <SealChip seal={turn.elfSeal} verified={verified} />
          </div>
          {verified && (
            <p className="dim" style={{ margin: "10px 0 0", fontSize: "0.9rem" }}>
              Its hash was on screen before anyone's pick was revealed, and it matches: Tinsel couldn't change its guess.
            </p>
          )}
          {reveal.elfBeaters.length > 0 && (
            <p style={{ margin: "10px 0 0", fontWeight: 800 }} className="gold">
              Beat the Elf: {reveal.elfBeaters.map((id) => (id === mySeatId ? "you" : names.get(id)?.name)).join(", ")} +1
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Scores ──────────────────────────────────────────────────────────────

export function HumansVsElf({ humans, elf }: { humans: number; elf: number }) {
  const total = humans + elf;
  const pct = total === 0 ? 50 : (humans / total) * 100;
  return (
    <div className="vs-bar" aria-label={`Humans ${humans}, Elf ${elf}`}>
      <span className="vs-label">Humans {humans}</span>
      <div className="vs-track">
        <div className="vs-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="vs-label">
        {elf} Elf <ElfAvatar kind="tinsel" size={26} />
      </span>
    </div>
  );
}

export function Scoreboard({ view, mySeatId }: { view: ViewState; mySeatId?: string }) {
  const rows = view.seats
    .filter((s) => s.kind !== "nani")
    .map((s) => ({ seat: s, pts: view.scores[s.id] ?? 0 }))
    .sort((a, b) => b.pts - a.pts);
  return (
    <div className="scoreboard">
      {rows.map(({ seat, pts }) => (
        <div key={seat.id} className={`score-row${seat.id === mySeatId ? " me" : ""}`}>
          <Avatar seat={seat} size={32} />
          <span style={{ fontWeight: 800 }}>
            {seat.id === mySeatId ? `${seat.name} (you)` : seat.name}
            {seat.kind !== "human" && <span className="faint"> · elf</span>}
          </span>
          <span className="pts">{pts}</span>
        </div>
      ))}
    </div>
  );
}

// ── Misc ────────────────────────────────────────────────────────────────

export function QR({ text }: { text: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    void QRCode.toString(text, { type: "svg", margin: 0, color: { dark: "#22102a", light: "#fdf8ee" }, errorCorrectionLevel: "M" }).then(setSvg);
  }, [text]);
  return <div className="qr" role="img" aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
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
    </div>
  );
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
        <span className="dot live" /> The elves are moving the workshop to a fresh server…
      </div>
    );
  }
  if (status === "reconnecting") {
    return (
      <div className="banner warn" role="status">
        Reconnecting…
      </div>
    );
  }
  if (restartedAt && now - restartedAt < 6_000 && restored) {
    return (
      <div className="banner" role="status">
        <SealIcon size={22} verified /> Back! Your game survived a server {restored.reason === "drill" ? "restart drill" : "restart"}.
      </div>
    );
  }
  return null;
}

export function PrivacyNote() {
  return (
    <p className="faint" style={{ fontSize: "0.85rem", maxWidth: "62ch" }}>
      Know-It-Elf keeps your display name, your picks and rankings, and your Wish Card for this game. Our elf (Google Gemini, through
      Netlify AI Gateway) sees only the gift board, revealed rankings and your optional “This month I’m…” line, never your name. Wish Cards
      are private links you can delete any time, and everything is deleted on 31 January 2027. No accounts, no ads, no tracking.
    </p>
  );
}

export function seatMap(view?: ViewState): Map<string, Seat> {
  return new Map((view?.seats ?? []).map((s) => [s.id, s]));
}
