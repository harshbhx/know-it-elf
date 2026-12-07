import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { celebrate } from "../lib/celebrate.ts";
import type { ClientMessage } from "../../shared/types.ts";
import { ElfAvatar } from "../art/Art.tsx";
import { TinselSeal, avatarColors } from "../components/Marks.tsx";
import { CatalogPage, GiftTile, LETTERS, PrivacyNote, Shell, Toast, seatMap } from "../components/ui.tsx";
import { ConnectionBanner, ElsewhereNotice, HumansVsElf, Notebook, PickBoard, RankBoard, RevealTheatre, Scoreboard, SealChip, TurnProgress } from "../components/game.tsx";
import { navigate, onLinkClick } from "../lib/router.ts";
import { clearSession, loadSession, saveCardKey, saveSession } from "../lib/storage.ts";
import { unlockAudio } from "../lib/sound.ts";
import { useGame, useWakeLock } from "../lib/socket.ts";

const COPY = [
  { title: "What would you want?", sub: "Tinsel knows nothing about you yet. Watch it guess cold." },
  { title: "Rank again", sub: "Tinsel has read your first reveal. Can it read you now?" },
  { title: "Now you guess", sub: "What would Nani want? Beat Tinsel to it." },
];

export function Solo() {
  const existing = loadSession("solo");
  const [started, setStarted] = useState(!!existing);
  const [name, setName] = useState("");
  const [line, setLine] = useState("");

  if (!started) {
    return (
      <Shell current="solo">
        <section className="page form-page">
          <div className="form-intro">
            <h1>Teach the elf</h1>
            <p className="dim">
              You rank gifts on two boards while Tinsel, Sprig and Holly try to guess you. Tinsel starts with a blank notebook and learns from each
              reveal. Then you swap seats and try to beat Tinsel at guessing what Nani, a grandmother, would want. About four minutes.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              unlockAudio();
              setStarted(true);
            }}
          >
            <div className="field">
              <label htmlFor="solo-name">Your name (optional)</label>
              <input
                id="solo-name"
                className="input"
                maxLength={14}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="We'll make one up"
                autoComplete="nickname"
              />
            </div>
            <div className="field">
              <label htmlFor="solo-line">This month I'm… (optional)</label>
              <input
                id="solo-line"
                className="input"
                maxLength={40}
                value={line}
                onChange={(e) => setLine(e.target.value)}
                placeholder="training for a marathon"
                aria-describedby="solo-line-hint"
              />
              <span className="hint-text" id="solo-line-hint">
                Tinsel reads this. Keep it general: no names or personal details.
              </span>
            </div>
            <button type="submit" className="btn btn-primary btn-big">
              Start the game
            </button>
          </form>
          <PrivacyNote />
        </section>
      </Shell>
    );
  }
  return <SoloGame name={name} line={line} onReset={() => setStarted(false)} />;
}

function SoloGame({ name, line, onReset }: { name: string; line: string; onReset: () => void }) {
  const hello = useCallback((): ClientMessage => {
    const session = loadSession("solo");
    if (session?.room && session.seatToken) return { t: "hello", role: "solo", room: session.room, seatToken: session.seatToken };
    return { t: "hello", role: "solo", name: name || undefined, line: line || undefined };
  }, [name, line]);
  const game = useGame({
    enabled: true,
    hello,
    onWelcome: (m) => {
      if (m.seatToken) saveSession("solo", { room: m.room, seatToken: m.seatToken });
    },
  });
  const { state: view, send } = game;
  const [revealDone, setRevealDone] = useState(false);
  const names = useMemo(() => seatMap(view), [view]);
  const colors = useMemo(() => avatarColors(view?.seats ?? []), [view?.seats]);
  useWakeLock(true);

  if (game.elsewhere) {
    return (
      <Shell>
        <ElsewhereNotice onTakeOver={game.retry} />
      </Shell>
    );
  }
  if (game.fatal) {
    return (
      <Shell>
        <section className="page notice">
          <h1>That game has ended</h1>
          <p className="dim">{game.fatal}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              clearSession("solo");
              onReset();
            }}
          >
            Start a new solo game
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
          <p>{game.status === "offline" ? "Can't reach the game server." : "Setting up your board…"}</p>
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
  const turn = view.turn;
  const copy = COPY[Math.max(0, Math.min(2, view.turnIndex))]!;
  const nani = names.get("nani");
  const isLast = view.turnIndex >= view.turnCount - 1;
  const meta = `Board ${view.turnIndex + 1} of ${view.turnCount}. ${view.bandLabel} each.`;
  const forNani = turn?.gifteeId === "nani";

  return (
    <Shell wide current="solo" stage>
      <ConnectionBanner status={game.status} restartedAt={game.restartedAt} restored={view.restored} onResume={game.retry} />
      <Toast message={game.error} onClose={game.clearError} />
      {view.phase === "finale" ? (
        <Finale
          view={view}
          me={me}
          onAgain={() => {
            clearSession("solo");
            onReset();
          }}
        />
      ) : (
        <div className="game">
          <div className="game-main">
            <header className="turn-head">
              <div>
                <TurnProgress index={view.turnIndex} count={view.turnCount} noun="Board" />
                <h1>{copy.title}</h1>
                <p>{copy.sub}</p>
              </div>
              <SealChip seal={turn?.elfSeal} />
            </header>

            {forNani && nani && view.phase !== "reveal" && (
              <aside className="giftee-note">
                <ElfAvatar kind="nani" size={48} />
                <p>
                  <b>Nani</b>
                  <span>“{nani.line}”</span>
                </p>
              </aside>
            )}

            {turn && view.phase === "board" && (
              <CatalogPage title={forNani ? "Gifts for Nani" : "Gifts for you"} meta={meta}>
                <p className="hint" role="status">
                  <TinselSeal size={24} /> Tinsel is choosing its guess…
                </p>
                <div className="board" role="list" aria-busy="true" aria-label="Gifts">
                  {turn.board.map((card, i) => (
                    <GiftTile key={card.id} card={card} letter={LETTERS[i]} dimmed />
                  ))}
                </div>
              </CatalogPage>
            )}

            {turn && view.phase === "picking" && turn.gifteeId === me && (
              <RankBoard board={turn.board} onSeal={(r) => send({ t: "rank", ...r })} disabled={view.you?.locked} title="Gifts for you" meta={meta} />
            )}

            {turn && view.phase === "picking" && forNani && (
              <>
                {view.you?.locked ? (
                  <p className="status-line" role="status">
                    <Icon name="lock" /> Locked in. The reveal starts in a moment.
                  </p>
                ) : (
                  <PickBoard
                    board={turn.board}
                    onSeal={(cardId) => send({ t: "pick", cardId })}
                    me={mySeat}
                    colors={colors}
                    title="Gifts for Nani"
                    meta={meta}
                  />
                )}
              </>
            )}

            {turn?.reveal && view.phase === "reveal" && (
              <>
                <RevealTheatre
                  key={turn.index}
                  view={view}
                  names={names}
                  mySeatId={me}
                  onDone={() => setRevealDone(true)}
                  title={forNani ? "Nani's ranking" : "Your ranking"}
                  meta={meta}
                />
                <div className="actions">
                  <span className="dim">{turn.index === 0 ? "Look at Tinsel's notes: it just learned something about you." : ""}</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-big"
                    onClick={() => {
                      setRevealDone(false);
                      send({ t: "next", phase: view.phase, turn: view.turnIndex });
                    }}
                    disabled={!revealDone && view.phaseElapsedMs < 6_000}
                  >
                    {isLast ? "See my wish card" : "Next board"}
                  </button>
                </div>
              </>
            )}
          </div>

          <aside className="game-side">
            <Notebook lines={view.notebook?.lines ?? []} title={forNani ? "Tinsel's notes on Nani" : "Tinsel's notes on you"} />
            <section className="scores">
              <h2 className="side-title">Scores</h2>
              <Scoreboard view={view} mySeatId={me} />
            </section>
            <UnderTheHood code={view.code} onDrill={() => send({ t: "drill" })} restarts={view.restartsSurvived} />
          </aside>
        </div>
      )}
    </Shell>
  );
}

function UnderTheHood({ code, onDrill, restarts }: { code: string; onDrill: () => void; restarts: number }) {
  return (
    <details className="hood">
      <summary>
        <Icon name="server" /> Under the hood
      </summary>
      <p>
        This game lives in the memory of one Netlify Server instance (room <code>{code}</code>). The button runs the real restart path: a snapshot to
        Netlify Blobs, your socket closed with code 1012, and the game rebuilt when you reconnect.
      </p>
      <button type="button" className="btn btn-small" onClick={onDrill}>
        <Icon name="restart" size={18} /> Restart this game's server
      </button>
      {restarts > 0 && (
        <p className="fine">
          Survived {restarts} real restart{restarts === 1 ? "" : "s"}.
        </p>
      )}
      <p className="fine">
        <a href="/how" onClick={onLinkClick}>
          See the live server stats
        </a>
      </p>
    </details>
  );
}

function Finale({ view, me, onAgain }: { view: NonNullable<ReturnType<typeof useGame>["state"]>; me?: string; onAgain: () => void }) {
  const token = view.you?.cardToken;
  const cardKey = view.you?.cardKey;
  useEffect(() => {
    if (token && cardKey) saveCardKey(token, cardKey);
  }, [token, cardKey]);
  const tinsel = view.scores["elf-tinsel"] ?? 0;
  const mine = me ? (view.scores[me] ?? 0) : 0;
  const beatTheElf = view.humansVsElf.humans > 0;
  useEffect(() => {
    if (beatTheElf) celebrate("finale");
  }, [beatTheElf]);
  return (
    <section className="page finale">
      <span className="you-ring">
        <TinselSeal size={72} />
      </span>
      <h1>{beatTheElf ? "You beat the elf on Nani." : "Tinsel read Nani better this time."}</h1>
      <p className="dim">
        Tinsel scored {tinsel} {tinsel === 1 ? "point" : "points"} reading you and Nani. You scored {mine} guessing for Nani. Imagine what your actual
        friends would do.
      </p>
      <div className="finale-vs panel">
        <HumansVsElf humans={view.humansVsElf.humans} elf={view.humansVsElf.elf} />
      </div>
      <dl className="finale-stats">
        <div>
          <dt>Tinsel reading you and Nani</dt>
          <dd>{tinsel}</dd>
        </div>
        <div>
          <dt>You, guessing for Nani</dt>
          <dd>{mine}</dd>
        </div>
      </dl>
      <div className="cta">
        {token ? (
          <a className="btn btn-primary btn-big" href={`/card/${token}`} onClick={onLinkClick}>
            Open my wish card
          </a>
        ) : (
          <p className="status-line" role="status">
            Writing your wish card…
          </p>
        )}
        <button type="button" className="btn btn-big" onClick={() => navigate("/host")}>
          Host a party with friends
        </button>
      </div>
      <button type="button" className="btn-link" onClick={onAgain}>
        Play solo again
      </button>
    </section>
  );
}
