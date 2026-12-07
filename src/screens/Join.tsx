import { useCallback, useEffect, useMemo, useState } from "react";
import type { ClientMessage, ViewState } from "../../shared/types.ts";
import { Avatar } from "../art/Art.tsx";
import { CoalMark, PlayerDot, RANK_WORDS, RankMark, TinselSeal, avatarColors, type AvatarColor } from "../components/Marks.tsx";
import { GiftTile, LETTERS, PrivacyNote, Shell, Toast, seatMap } from "../components/ui.tsx";
import { ConnectionBanner, ElsewhereNotice, LEAD_MS, PickBoard, RankBoard, STEP_MS, TimerBar, TurnProgress, clockTotal } from "../components/game.tsx";
import { buzz } from "../lib/haptics.ts";
import { Icon } from "../components/Icon.tsx";
import { navigate, onLinkClick } from "../lib/router.ts";
import { clearSession, loadSession, saveCardKey, saveSession, takeJoinDraft } from "../lib/storage.ts";
import { unlockAudio } from "../lib/sound.ts";
import { useGame, useWakeLock } from "../lib/socket.ts";

export function Join({ code }: { code?: string }) {
  const session = code ? loadSession("player", code) : undefined;
  const [joined, setJoined] = useState<{ room: string; name: string; line: string } | undefined>(() => {
    if (!code) return undefined;
    if (session?.seatToken) return { room: code, name: "", line: "" };
    // Came from the join pill on the front page: join straight away.
    const draft = takeJoinDraft(code);
    return draft ? { room: code, name: draft.name, line: "" } : undefined;
  });
  const [room, setRoom] = useState(code ?? "");
  const [name, setName] = useState("");
  const [line, setLine] = useState("");

  if (joined) return <PlayerGame key={joined.room} {...joined} onLeave={() => setJoined(undefined)} />;

  const valid = /^[A-Za-z]{4,6}$/.test(room.trim());
  return (
    <Shell current="join">
      <section className="page form-page">
        <div className="form-intro">
          <h1>Grab a seat</h1>
          <p className="dim">Type the room code from the TV. You'll play from this phone, so keep it handy.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            unlockAudio();
            const r = room.trim().toUpperCase();
            if (!code || code !== r) history.replaceState(null, "", `/join/${r}`);
            setJoined({ room: r, name: name.trim(), line: line.trim() });
          }}
        >
          <div className="field">
            <label htmlFor="code">Room code</label>
            <input
              id="code"
              className="input code-input"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={6}
              value={room}
              onChange={(e) => setRoom(e.target.value.replace(/[^a-z]/gi, "").toUpperCase())}
              placeholder="ABCD"
            />
          </div>
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input
              id="name"
              className="input"
              maxLength={14}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Leave blank for an elf name"
              autoComplete="nickname"
            />
          </div>
          <div className="field">
            <label htmlFor="line">This month I'm… (optional)</label>
            <input
              id="line"
              className="input"
              maxLength={40}
              value={line}
              onChange={(e) => setLine(e.target.value)}
              placeholder="learning to bake"
              aria-describedby="line-hint"
            />
            <span className="hint-text" id="line-hint">
              Everyone sees it, and so does Tinsel. It's a hint, so keep it fun.
            </span>
          </div>
          <button type="submit" className="btn btn-primary btn-big" disabled={!valid}>
            Join the party
          </button>
        </form>
        <PrivacyNote />
      </section>
    </Shell>
  );
}

function PlayerGame({ room, name, line, onLeave }: { room: string; name: string; line: string; onLeave: () => void }) {
  const hello = useCallback((): ClientMessage => {
    const session = loadSession("player", room);
    if (session?.seatToken) return { t: "hello", role: "player", room, seatToken: session.seatToken };
    return { t: "hello", role: "player", room, name: name || undefined, line: line || undefined };
  }, [room, name, line]);
  const game = useGame({
    enabled: true,
    hello,
    onWelcome: (m) => {
      if (m.seatToken) saveSession("player", { room: m.room, seatToken: m.seatToken }, true);
    },
  });
  const view = game.state;
  const names = useMemo(() => seatMap(view), [view]);
  // Keep the key that lets this phone delete its wish card.
  const cardToken = view?.you?.cardToken;
  const cardKey = view?.you?.cardKey;
  useEffect(() => {
    if (cardToken && cardKey) saveCardKey(cardToken, cardKey);
  }, [cardToken, cardKey]);
  const colors = useMemo(() => avatarColors(view?.seats ?? []), [view?.seats]);
  useWakeLock(!!view && view.phase !== "finale");

  const leave = () => {
    clearSession("player", room);
    onLeave();
    navigate("/join", true);
  };

  if (game.elsewhere) {
    return (
      <Shell>
        <ElsewhereNotice onTakeOver={game.retry} />
      </Shell>
    );
  }
  if (game.fatal || game.bye) {
    return (
      <Shell>
        <section className="page notice">
          <h1>{game.bye ? "You've left the game" : "Can't join that room"}</h1>
          <p className="dim">{game.bye ?? game.fatal}</p>
          <button type="button" className="btn btn-primary" onClick={leave}>
            Join another room
          </button>
        </section>
      </Shell>
    );
  }
  if (!view) {
    return (
      <Shell>
        <section className="waiting" aria-live="polite">
          <TinselSeal size={64} />
          <p>{game.status === "offline" ? "No connection." : `Joining room ${room}…`}</p>
          {game.status === "offline" && (
            <button type="button" className="btn" onClick={game.retry}>
              Try again
            </button>
          )}
        </section>
      </Shell>
    );
  }
  const me = view.you?.seatId;
  const mySeat = me ? names.get(me) : undefined;
  return (
    <Shell bare current="join" stage>
      <ConnectionBanner status={game.status} restartedAt={game.restartedAt} restored={view.restored} onResume={game.retry} />
      <Toast message={game.error} onClose={game.clearError} />
      <header className="me-bar">
        {mySeat && <Avatar seat={mySeat} size={40} colors={colors} />}
        <span className="me-name">
          <span className="me-name-text">{mySeat?.name}</span>
          <small>Room {view.code}</small>
        </span>
        <span className="me-score" aria-label={`${me ? (view.scores[me] ?? 0) : 0} points`}>
          <b>{me ? (view.scores[me] ?? 0) : 0}</b>
          <small>{(me ? (view.scores[me] ?? 0) : 0) === 1 ? "point" : "points"}</small>
        </span>
      </header>
      <PhoneBody view={view} me={me} names={names} colors={colors} send={game.send} onLeave={leave} />
    </Shell>
  );
}

function PhoneBody({
  view,
  me,
  names,
  colors,
  send,
  onLeave,
}: {
  view: ViewState;
  me?: string;
  names: ReturnType<typeof seatMap>;
  colors: Map<string, AvatarColor>;
  send: (m: ClientMessage) => void;
  onLeave: () => void;
}) {
  const turn = view.turn;
  const giftee = turn ? names.get(turn.gifteeId) : undefined;
  const mySeat = me ? names.get(me) : undefined;
  const meta = `Turn ${view.turnIndex + 1} of ${view.turnCount}. ${view.bandLabel} each.`;

  if (view.phase === "lobby") {
    const others = view.seats.filter((s) => s.kind === "human" && s.id !== me);
    return (
      <section className="page phone-card">
        {mySeat && (
          <span className="you-ring">
            <PlayerDot seat={mySeat} colors={colors} size={88} />
          </span>
        )}
        <h1>You're in!</h1>
        <p className="dim">That's you for the game: your colour and initial. Watch the TV: the host starts when everyone has joined.</p>
        <div className="phone-panel">
          <p className="phone-panel-title">
            {others.length === 0 ? "You're the first one here" : `${others.length + 1} players in the room`}
          </p>
          <ul className="avatar-stack" aria-label="Players in the room">
            {mySeat && (
              <li>
                <PlayerDot seat={mySeat} colors={colors} size={40} label={`${mySeat.name} (you)`} />
              </li>
            )}
            {others.map((s) => (
              <li key={s.id}>
                <PlayerDot seat={s} colors={colors} size={40} label={s.name} />
              </li>
            ))}
            <li>
              <TinselSeal size={40} title="Tinsel, the AI elf" />
            </li>
          </ul>
          <p className="waiting-dots" role="status">
            Waiting for the host to start
          </p>
        </div>
        <button type="button" className="btn-link" onClick={onLeave}>
          Leave this room
        </button>
      </section>
    );
  }
  if (view.phase === "finale") {
    const token = view.you?.cardToken;
    const mine = (view.awards ?? []).filter((a) => a.seatId === me);
    return (
      <section className="page phone-card">
        <span className="you-ring">{mySeat ? <PlayerDot seat={mySeat} colors={colors} size={72} /> : <TinselSeal size={72} />}</span>
        <h1>That's a wrap</h1>
        <p className="dim">
          You finished with {me ? (view.scores[me] ?? 0) : 0} {(me ? (view.scores[me] ?? 0) : 0) === 1 ? "point" : "points"}. Your wish card has your top three and what
          everyone got wrong about you.
        </p>
        {mine.length > 0 && (
          <ul className="my-awards">
            {mine.map((a) => (
              <li key={a.id}>
                <span className="award-icon">
                  <Icon name="trophy" size={18} />
                </span>
                <span>
                  <b>{a.title}</b>
                  <small>{a.detail}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        {token ? (
          <a className="btn btn-primary btn-big" href={`/card/${token}`} onClick={onLinkClick}>
            Open my wish card
          </a>
        ) : (
          <p className="dim" role="status">
            Writing your wish card…
          </p>
        )}
        <button type="button" className="btn-link" onClick={onLeave}>
          Join another room
        </button>
      </section>
    );
  }
  if (!turn) return null;
  const isGiftee = turn.gifteeId === me;
  if (view.phase === "board") {
    return (
      <section className="page phone-card">
        <TurnProgress index={view.turnIndex} count={view.turnCount} />
        {isGiftee || !giftee ? <TinselSeal size={72} /> : <span className="you-ring"><PlayerDot seat={giftee} colors={colors} size={72} /></span>}
        <h1>{isGiftee ? "Your turn. Get ready to rank." : `Next up: gifts for ${giftee?.name}`}</h1>
        <p className="waiting-dots">Tinsel is sealing its guess</p>
      </section>
    );
  }
  if (view.phase === "picking") {
    if (view.you?.locked) {
      const picked = turn.mine?.pick ? turn.board.findIndex((c) => c.id === turn.mine!.pick) : -1;
      return (
        <section className="page phone-card" role="status">
          <span className="locked-mark" aria-hidden="true">
            <Icon name="lock" size={28} stroke="bold" />
          </span>
          <h1 tabIndex={-1} ref={focusOnMount}>
            Locked in
          </h1>
          <p className="dim">Nobody can see it until the reveal. Watch the TV.</p>
          {picked >= 0 && mySeat && (
            <div className="mini-tile">
              <GiftTile
                card={turn.board[picked]!}
                letter={LETTERS[picked]}
                selected
                dots={<PlayerDot seat={mySeat} colors={colors} />}
              />
            </div>
          )}
        </section>
      );
    }
    if (isGiftee) {
      return (
        <div className="phone-play">
          <h1 className="phone-title">Your turn: what would you want?</h1>
          <TimerBar remainingMs={view.timer.remainingMs} paused={view.timer.paused} totalMs={clockTotal(view.timer.kind)} />
          <RankBoard board={turn.board} onSeal={(r) => send({ t: "rank", ...r })} title="Gifts for you" meta={meta} />
        </div>
      );
    }
    return (
      <div className="phone-play">
        <h1 className="phone-title">What would {giftee?.name} want?</h1>
        {giftee?.line && (
          <p className="phone-line">
            {giftee.name} said: <span>“{giftee.line}”</span>
          </p>
        )}
        <TimerBar remainingMs={view.timer.remainingMs} paused={view.timer.paused} totalMs={clockTotal(view.timer.kind)} />
        <PickBoard
          board={turn.board}
          onSeal={(cardId) => send({ t: "pick", cardId })}
          me={mySeat}
          colors={colors}
          title={`Gifts for ${giftee?.name ?? "them"}`}
          meta={meta}
        />
      </div>
    );
  }
  if (view.phase === "reveal" || view.phase === "scores") {
    const reveal = turn.reveal;
    if (!reveal) {
      return (
        <section className="page phone-card">
          <h1>{turn.skipped ? "Turn skipped" : "Waiting for the next giftee…"}</h1>
        </section>
      );
    }
    const myPick = me ? reveal.picks[me] : undefined;
    const pts = me ? reveal.points[me] : undefined;
    const first = turn.board.find((c) => c.id === reveal.ranking.first)!;
    const rankOf = (id?: string) =>
      id === reveal.ranking.first
        ? 1
        : id === reveal.ranking.second
          ? 2
          : id === reveal.ranking.third
            ? 3
            : id === reveal.ranking.coal
              ? "coal"
              : undefined;
    const myRank = rankOf(myPick);
    const pickedIndex = myPick ? turn.board.findIndex((c) => c.id === myPick) : -1;
    if (isGiftee) {
      return (
        <section className="page phone-card">
          <TinselSeal size={72} />
          <h1>Your ranking is on the TV</h1>
          <p className="dim">Watch your friends find out how well they know you. Tinsel is writing you into its notebook.</p>
        </section>
      );
    }
    // Your result waits until the TV unwraps your pick, so the phone never spoils the reveal.
    const myStep = myPick ? reveal.steps.findIndex((step) => step.cardIds.includes(myPick)) : -1;
    return (
      <PhoneResult
        key={turn.index}
        revealAt={view.phase === "scores" || myStep < 0 ? 0 : LEAD_MS + myStep * STEP_MS}
        elapsed={view.phaseElapsedMs}
        buzzAs={pts === undefined ? undefined : pts > 0 ? "win" : pts < 0 ? "coal" : "tap"}
      >
        {(ready) => (
          <section
            className={`page phone-card result${!ready ? " is-waiting" : pts === undefined ? "" : pts >= 3 ? " is-hit" : pts > 0 ? " is-close" : pts < 0 ? " is-coal" : " is-miss"}`}
            aria-live="polite"
          >
            <h1>
              {!ready
                ? "Watch the TV"
                : pts === undefined
                  ? "You didn't pick in time"
                  : pts >= 3
                    ? "Nailed it"
                    : pts > 0
                      ? "Close"
                      : pts < 0
                        ? "Coal. Ouch."
                        : "Missed it"}
            </h1>
            {pickedIndex >= 0 && mySeat && (
              <div className="mini-tile">
                <GiftTile
                  card={turn.board[pickedIndex]!}
                  letter={LETTERS[pickedIndex]}
                  selected={ready && typeof myRank === "number"}
                  coal={ready && myRank === "coal"}
                  current={ready}
                  wrap={{ open: ready, look: pickedIndex, big: myRank === 1 }}
                  note={
                    !ready
                      ? "your pick, still wrapped"
                      : typeof myRank === "number"
                        ? `your pick, their ${RANK_WORDS[myRank]} choice`
                        : myRank === "coal"
                          ? "your pick, their coal"
                          : "your pick, not in their top three"
                  }
                  marks={!ready ? undefined : typeof myRank === "number" ? <RankMark rank={myRank} /> : myRank === "coal" ? <CoalMark /> : undefined}
                  dots={<PlayerDot seat={mySeat} colors={colors} />}
                />
              </div>
            )}
            {!ready && <p className="dim">Your pick comes out of its wrapping in a moment.</p>}
            {ready && pts !== undefined && (
              <p className={`points-pill big${pts < 0 ? " is-minus" : pts > 0 ? "" : " is-zero"}`}>
                {pts > 0 ? `+${pts}` : pts < 0 ? `−${Math.abs(pts)}` : "0"} {Math.abs(pts) === 1 ? "point" : "points"}
              </p>
            )}
            {ready && (
              // The 1st choice and Tinsel's result come last on the TV, so they wait for it too.
              <PhoneResult
                key={`last-${turn.index}`}
                revealAt={view.phase === "scores" ? 0 : LEAD_MS + (reveal.steps.length - 1) * STEP_MS}
                elapsed={view.phaseElapsedMs}
              >
                {(last) =>
                  last ? (
                    <p className="dim">
                      {reveal.elfBeaters.includes(me!) && <span className="beat-note">+1 for beating the elf. </span>}
                      {giftee ? `${giftee.name}'s` : "Their"} 1st choice was {first.name}.
                    </p>
                  ) : (
                    <p className="dim">{giftee ? `${giftee.name}'s` : "Their"} 1st choice is still wrapped on the TV.</p>
                  )
                }
              </PhoneResult>
            )}
          </section>
        )}
      </PhoneResult>
    );
  }
  return null;
}

/**
 * Renders `children(false)` until `revealAt` ms into the reveal (the moment
 * the TV unwraps this player's pick), then `children(true)`, with a buzz.
 * The same tile stays on screen, so its wrapping comes off in place.
 */
/**
 * The lock-in button disappears when it's pressed, which would drop focus to the
 * page. Move it to the confirmation instead. Module-level, so React calls it once.
 */
function focusOnMount(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
}

function PhoneResult({
  revealAt,
  elapsed,
  buzzAs,
  children,
}: {
  revealAt: number;
  elapsed: number;
  buzzAs?: Parameters<typeof buzz>[0];
  children: (ready: boolean) => React.ReactNode;
}) {
  const [ready, setReady] = useState(() => elapsed >= revealAt);
  // "Skip to scores" moves the phase on, and revealAt drops to 0: show the result straight away.
  const shown = ready || elapsed >= revealAt;
  useEffect(() => {
    if (ready) return;
    const id = setTimeout(() => {
      setReady(true);
      if (buzzAs) buzz(buzzAs);
    }, revealAt - elapsed);
    return () => clearTimeout(id);
    // Timed once per turn (the parent keys this by turn), so later views don't restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <>{children(shown)}</>;
}
