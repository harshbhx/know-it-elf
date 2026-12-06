import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { celebrate } from "../lib/celebrate.ts";
import type { ClientMessage, ViewState } from "../../shared/types.ts";
import { Avatar } from "../art/Art.tsx";
import { TinselSeal, avatarColors } from "../components/Marks.tsx";
import { CatalogPage, GiftTile, LETTERS, Shell, Toast, seatMap } from "../components/ui.tsx";
import { ConnectionBanner, HumansVsElf, Notebook, QR, RevealTheatre, Scoreboard, SealChip, TimerRing, WhoSealed } from "../components/game.tsx";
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
          <p>Connecting the TV…</p>
        </section>
      </Shell>
    );
  }
  return (
    <Shell wide bare current="host">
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
            title={`Gifts for ${names.get(view.turn!.gifteeId)?.name ?? "them"}`}
            meta={meta(view)}
          />
          <div className="actions">
            <span />
            <button type="button" className="btn" onClick={() => game.send({ t: "next" })}>
              Skip to scores
            </button>
          </div>
        </div>
      )}
      {view.phase === "scores" && (
        <section className="tv-scores">
          <h1>
            {view.turn?.skipped ? "Turn skipped: the giftee didn't rank in time" : `Scores after turn ${view.turnIndex + 1} of ${view.turnCount}`}
          </h1>
          <ScorePanel view={view} />
          <button type="button" className="btn btn-primary btn-big" onClick={() => game.send({ t: "next" })}>
            Next giftee
          </button>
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
  return (
    <div className="lobby">
      <section className="lobby-join page">
        <QR text={joinUrl} />
        <div>
          <h1>Join on your phone</h1>
          <p className="lobby-how">
            Scan the code, or open <b>{location.host}/join</b> and type:
          </p>
          <p className="tv-code" aria-label={`Room code ${view.code.split("").join(" ")}`}>
            {view.code}
          </p>
          <p className="dim">{view.bandLabel} per gift. 2 to 8 players, and the elves fill empty seats. Everyone takes a turn as the giftee.</p>
        </div>
      </section>
      <section className="lobby-seats" aria-labelledby="seats-title">
        <div className="lobby-head">
          <h2 id="seats-title">
            {humans.length === 0 ? "Waiting for players…" : `${humans.length} ${humans.length === 1 ? "player" : "players"} in`}
          </h2>
          <button type="button" className="btn btn-primary btn-big" disabled={humans.length === 0} onClick={() => send({ t: "start" })}>
            <Icon name="play" size={20} filled /> Start the game
          </button>
        </div>
        <ul className="seats">
          {humans.map((seat) => (
            <li key={seat.id} className={seat.connected ? undefined : "is-away"}>
              <Avatar seat={seat} size={44} colors={colors} />
              <span className="seat-text">
                <span className="seat-name">{seat.name}</span>
                {seat.line && <span className="seat-line">“{seat.line}”</span>}
                {!seat.connected && <span className="seat-line">Away</span>}
              </span>
              <button type="button" className="icon-btn" aria-label={`Remove ${seat.name}`} onClick={() => send({ t: "kick", seatId: seat.id })}>
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
          <li>
            <TinselSeal size={44} />
            <span className="seat-text">
              <span className="seat-name">Tinsel</span>
              <span className="seat-line">The AI elf. Learns from every reveal.</span>
            </span>
          </li>
        </ul>
        {humans.length > 0 && humans.length < 3 && <p className="dim">It's best with 3 or more. With fewer, Sprig and Holly join in to guess.</p>}
      </section>
    </div>
  );
}

function TurnTitle({ view, names }: { view: ViewState; names: Map<string, ViewState["seats"][number]> }) {
  const giftee = view.turn ? names.get(view.turn.gifteeId) : undefined;
  const colors = useMemo(() => avatarColors(view.seats), [view.seats]);
  return (
    <header className="turn-head">
      <div className="giftee">
        {giftee && <Avatar seat={giftee} size={56} colors={colors} />}
        <div>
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
              <GiftTile key={card.id} card={card} letter={LETTERS[i]} />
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
          {view.phase === "picking" && (
            <TimerRing remainingMs={view.timer.remainingMs} paused={view.timer.paused} totalMs={view.timer.kind === "grace" ? 15_000 : 30_000} />
          )}
          <p>{view.phase === "picking" ? "Pick on your phones. Everything stays secret until the reveal." : "Dealing the board…"}</p>
        </div>
        <WhoSealed view={view} names={names} />
        <Notebook lines={view.notebook?.lines ?? []} title={`Tinsel's notes on ${giftee?.name ?? "them"}`} />
      </aside>
    </div>
  );
}

function ScorePanel({ view }: { view: ViewState }) {
  return (
    <div className="score-panel">
      <HumansVsElf humans={view.humansVsElf.humans} elf={view.humansVsElf.elf} />
      <Scoreboard view={view} />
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
      <header>
        <h1>{humans >= elf ? "The humans know each other best." : "Tinsel knows you better. Awkward."}</h1>
        <HumansVsElf humans={humans} elf={elf} />
        <p>Check your phones: everyone has a private wish card to keep, share with their Secret Santa, or delete.</p>
      </header>
      <ul className="awards">
        {(view.awards ?? []).map((award) => {
          const seat = names.get(award.seatId);
          return (
            <li key={award.id} className="page">
              {seat && <Avatar seat={seat} size={56} colors={colors} />}
              <h2>{award.title}</h2>
              <p className="award-who">{seat?.name}</p>
              <p className="dim">{award.detail}</p>
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn btn-primary btn-big" onClick={() => navigate("/host")}>
        New game, new room
      </button>
    </section>
  );
}
