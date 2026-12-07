import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { celebrate } from "../lib/celebrate.ts";
import type { ClientMessage, ViewState } from "../../shared/types.ts";
import { Avatar } from "../art/Art.tsx";
import { TinselSeal, avatarColors } from "../components/Marks.tsx";
import { CatalogPage, GiftTile, LETTERS, Shell, Toast, seatMap } from "../components/ui.tsx";
import {
  ConnectionBanner,
  ElsewhereNotice,
  HumansVsElf,
  Notebook,
  Podium,
  QR,
  RevealTheatre,
  Scoreboard,
  SealChip,
  TimerRing,
  TurnProgress,
  WhoSealed,
  clockTotal,
  turnDeltas,
} from "../components/game.tsx";
import { api } from "../lib/api.ts";
import { navigate } from "../lib/router.ts";
import { loadSession, saveSession } from "../lib/storage.ts";
import { useGame, useWakeLock } from "../lib/socket.ts";

export function Host({ code }: { code?: string }) {
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (code) return;
    api
      .createRoom()
      .then(({ code: room, hostToken }) => {
        saveSession("host", { room, hostToken }, true);
        navigate(`/host/${room}`, true);
      })
      .catch((e: Error) => setError(e.message));
  }, [code]);
  if (!code) {
    return (
      <Shell bare current="host">
        <section className="waiting" aria-live="polite">
          <TinselSeal size={64} />
          <p>{error ? `Couldn't open a room: ${error}` : "Opening a room…"}</p>
        </section>
      </Shell>
    );
  }
  const session = loadSession("host", code);
  if (!session?.hostToken) {
    return (
      <Shell>
        <section className="page notice">
          <h1>This screen isn't the host</h1>
          <p className="dim">Room {code} was opened on another screen. Playing? Join from your phone.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate(`/join/${code}`)}>
            Join room {code}
          </button>
        </section>
      </Shell>
    );
  }
  return <HostGame code={code} hostToken={session.hostToken} />;
}

function HostGame({ code, hostToken }: { code: string; hostToken: string }) {
  const hello = useCallback((): ClientMessage => ({ t: "hello", role: "tv", room: code, hostToken }), [code, hostToken]);
  const game = useGame({ enabled: true, hello });
  const view = game.state;
  const names = useMemo(() => seatMap(view), [view]);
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
          <h1>Room {code} has closed</h1>
          <p className="dim">{game.fatal}</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate("/host")}>
            Open a new room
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
          <p>{game.status === "offline" ? "Can't reach the game server." : "Connecting the TV…"}</p>
          {game.status === "offline" && (
            <button type="button" className="btn" onClick={game.retry}>
              Try again
            </button>
          )}
        </section>
      </Shell>
    );
  }
  const giftee = view.turn ? names.get(view.turn.gifteeId) : undefined;
  // Says which screen the tap came from, so a double tap can't skip straight past the scores.
  const next = () => game.send({ t: "next", phase: view.phase, turn: view.turnIndex });
  return (
    <Shell wide bare current="host" stage>
      <ConnectionBanner status={game.status} restartedAt={game.restartedAt} restored={view.restored} onResume={game.retry} />
      <Toast message={game.error} onClose={game.clearError} />
      {view.phase === "lobby" && <Lobby view={view} send={game.send} />}
      {(view.phase === "board" || view.phase === "picking") && <Picking view={view} names={names} />}
      {view.phase === "reveal" && (
        <div className="tv-reveal">
          <TurnTitle view={view} names={names} />
          <RevealTheatre
            key={view.turnIndex}
            view={view}
            names={names}
            title={`Gifts for ${giftee?.name ?? "them"}`}
            meta={meta(view)}
          />
          <div className="actions">
            <span className="dim">Scores come up on their own when the last gift is open.</span>
            <button type="button" className="btn" onClick={next}>
              Skip to scores
            </button>
          </div>
        </div>
      )}
      {view.phase === "scores" && (
        <section className="tv-scores">
          <div className="tv-scores-lead">
            <TurnProgress index={view.turnIndex} count={view.turnCount} />
            <h1>
              {view.turn?.skipped
                ? "Turn skipped: the giftee didn't rank in time"
                : view.turnIndex + 1 >= view.turnCount
                  ? "Final scores"
                  : `Scores after turn ${view.turnIndex + 1} of ${view.turnCount}`}
            </h1>
            <div className="panel">
              <HumansVsElf humans={view.humansVsElf.humans} elf={view.humansVsElf.elf} big />
            </div>
            <button type="button" className="btn btn-primary btn-big" onClick={next}>
              Next giftee
            </button>
          </div>
          <div className="panel tv-board">
            <h2 className="side-title">Leaderboard</h2>
            <Scoreboard view={view} deltas={turnDeltas(view)} bars />
          </div>
        </section>
      )}
      {view.phase === "finale" && <Finale view={view} />}
      {view.phase !== "lobby" && view.phase !== "finale" && (
        <div className="tv-drill">
          <button
            type="button"
            className="btn btn-small btn-quiet"
            onClick={() => game.send({ t: "drill" })}
            title="Snapshot this room to Netlify Blobs, close every socket with 1012, and rebuild it"
          >
            <Icon name="restart" size={16} /> Restart drill
          </button>
        </div>
      )}
    </Shell>
  );
}

const meta = (view: ViewState) => `Turn ${view.turnIndex + 1} of ${view.turnCount}. ${view.bandLabel} each.`;

function Lobby({ view, send }: { view: ViewState; send: (m: ClientMessage) => void }) {
  const joinUrl = `${location.origin}/join/${view.code}`;
  const humans = view.seats.filter((s) => s.kind === "human");
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  const open = Math.max(0, Math.min(MAX_PLAYERS, Math.max(4, humans.length + 1)) - humans.length);
  return (
    <div className="lobby">
      <section className="lobby-join panel">
        <QR text={joinUrl} />
        <div className="lobby-copy">
          <h1>Join on your phone</h1>
          <p className="lobby-how">
            Scan the code, or open <b>{location.host}/join</b> and type:
          </p>
          <p className="tv-code" aria-label={`Room code ${view.code.split("").join(" ")}`}>
            {view.code.split("").map((ch, i) => (
              <span key={i} className="code-key">
                {ch}
              </span>
            ))}
          </p>
          <ul className="lobby-facts">
            <li>
              <Icon name="gift" size={18} /> {view.bandLabel} per gift
            </li>
            <li>
              <Icon name="join" size={18} /> 2 to 8 players
            </li>
            <li>
              <Icon name="sparkle" size={18} /> Everyone takes a turn as the giftee
            </li>
          </ul>
        </div>
      </section>
      <section className="lobby-seats panel" aria-labelledby="seats-title">
        <div className="lobby-head">
          <h2 id="seats-title">
            {humans.length === 0 ? "Waiting for players" : `${humans.length} ${humans.length === 1 ? "player" : "players"} in`}
          </h2>
          <p className="dim">
            {humans.length === 0
              ? "Names pop up here as phones join."
              : humans.length < 3
                ? "Best with 3 or more. With fewer, Sprig and Holly join in to guess."
                : "Everyone in? Start when you're ready."}
          </p>
        </div>
        <ul className="seats">
          {humans.map((seat) => (
            <li key={seat.id} className={`seat${seat.connected ? "" : " is-away"}`}>
              <Avatar seat={seat} size={48} colors={colors} />
              <span className="seat-text">
                <span className="seat-name">{seat.name}</span>
                <span className="seat-line">{!seat.connected ? "Away" : seat.line ? `“${seat.line}”` : "Ready"}</span>
              </span>
              <button type="button" className="icon-btn" aria-label={`Remove ${seat.name}`} onClick={() => send({ t: "kick", seatId: seat.id })}>
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
          {Array.from({ length: open }, (_, i) => (
            <li key={`open-${i}`} className="seat is-open" aria-hidden="true">
              <span className="seat-empty" />
              <span className="seat-text">
                <span className="seat-name">Open seat</span>
                <span className="seat-line">Waiting for a phone</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="seat is-rival">
          <TinselSeal size={48} />
          <span className="seat-text">
            <span className="seat-name">Tinsel, your rival</span>
            <span className="seat-line">The AI elf. It guesses every turn and learns from every reveal.</span>
          </span>
        </div>
        <button type="button" className="btn btn-primary btn-big btn-block" disabled={humans.length === 0} onClick={() => send({ t: "start" })}>
          <Icon name="play" size={20} filled /> Start the game
        </button>
      </section>
    </div>
  );
}

const MAX_PLAYERS = 8;

function TurnTitle({ view, names }: { view: ViewState; names: Map<string, ViewState["seats"][number]> }) {
  const giftee = view.turn ? names.get(view.turn.gifteeId) : undefined;
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  return (
    <header className="turn-head">
      <div className="giftee">
        {giftee && <Avatar seat={giftee} size={64} colors={colors} />}
        <div>
          <TurnProgress index={view.turnIndex} count={view.turnCount} />
          <h1>{view.phase === "reveal" ? (giftee ? `${giftee.name}'s ranking` : "The ranking") : `${giftee?.name ?? "Someone"} is ranking`}</h1>
          {giftee?.line && <p className="giftee-line">“{giftee.line}”</p>}
        </div>
      </div>
      <SealChip seal={view.turn?.elfSeal} />
    </header>
  );
}

function Picking({ view, names }: { view: ViewState; names: Map<string, ViewState["seats"][number]> }) {
  const turn = view.turn!;
  const giftee = names.get(turn.gifteeId);
  return (
    <div className="game">
      <div className="game-main">
        <TurnTitle view={view} names={names} />
        <CatalogPage title={`Gifts for ${giftee?.name ?? "them"}`} meta={meta(view)}>
          <div className="board" role="list" aria-label="Gifts">
            {turn.board.map((card, i) => (
              <GiftTile key={card.id} card={card} letter={LETTERS[i]} listItem dimmed={view.phase === "board"} />
            ))}
          </div>
        </CatalogPage>
        {view.timer.kind === "grace" && (
          <p className="banner" role="status">
            Extra time for {giftee?.name ?? "the giftee"} to rank their top three.
          </p>
        )}
      </div>
      <aside className="game-side">
        <div className="tv-clock">
          {view.phase === "picking" ? (
            <TimerRing remainingMs={view.timer.remainingMs} paused={view.timer.paused} totalMs={clockTotal(view.timer.kind)} big />
          ) : (
            <TinselSeal size={64} />
          )}
          <p>
            <b>{view.phase === "picking" ? "Pick on your phones" : "Dealing the board…"}</b>
            <span>{view.phase === "picking" ? "Everything stays secret until the reveal." : "Tinsel seals its guess first."}</span>
          </p>
        </div>
        <WhoSealed view={view} names={names} />
        <Notebook lines={view.notebook?.lines ?? []} title={`Tinsel's notes on ${giftee?.name ?? "them"}`} />
      </aside>
    </div>
  );
}

function Finale({ view }: { view: ViewState }) {
  const names = seatMap(view);
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  const { humans, elf } = view.humansVsElf;
  useEffect(() => {
    celebrate("finale");
  }, []);
  return (
    <section className="finale-tv">
      <header className="finale-hero">
        <h1>{humans >= elf ? "The humans know each other best." : "Tinsel knows you better. Awkward."}</h1>
        <p>Check your phones: everyone has a private wish card to keep, share with their Secret Santa, or delete.</p>
      </header>
      <div className="finale-grid">
        <div className="panel finale-podium">
          <h2 className="side-title">Top of the table</h2>
          <Podium view={view} />
        </div>
        <div className="finale-right">
          <div className="panel">
            <HumansVsElf humans={humans} elf={elf} big />
          </div>
          <ul className="awards">
            {(view.awards ?? []).map((award) => {
              const seat = names.get(award.seatId);
              return (
                <li key={award.id} className="award">
                  <span className="award-icon">
                    <Icon name="trophy" size={20} />
                  </span>
                  {seat && <Avatar seat={seat} size={40} colors={colors} />}
                  <span className="award-text">
                    <h2>{award.title}</h2>
                    <span className="award-who">{seat?.name}</span>
                    <span className="dim">{award.detail}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <button type="button" className="btn btn-primary btn-big" onClick={() => navigate("/host")}>
        New game, new room
      </button>
    </section>
  );
}
