import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { celebrate } from "../lib/celebrate.ts";
import type { ClientMessage, ViewState } from "../../shared/types.ts";
import { Avatar, ElfAvatar } from "../art/Art.tsx";
import {
  ConnectionBanner,
  Envelopes,
  GiftCard,
  HumansVsElf,
  Notebook,
  QR,
  RevealTheatre,
  Scoreboard,
  SealChip,
  Shell,
  TimerRing,
  Toast,
  seatMap,
} from "../components/ui.tsx";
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
      <Shell>
        <div className="center" style={{ padding: 80 }}>
          <ElfAvatar kind="tinsel" size={96} />
          <p className="dim">{error ?? "Opening a room…"}</p>
        </div>
      </Shell>
    );
  }
  const session = loadSession("host", code);
  if (!session?.hostToken) {
    return (
      <Shell>
        <div className="panel center" style={{ maxWidth: 560, margin: "40px auto" }}>
          <h2>This screen isn't the host</h2>
          <p className="dim">Room {code} was opened on another screen. Playing? Join from your phone.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate(`/join/${code}`)}>
            Join room {code}
          </button>
        </div>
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
        <div className="panel center" style={{ maxWidth: 520, margin: "40px auto" }}>
          <h2>Room {code} is gone</h2>
          <p className="dim">{game.fatal}</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate("/host")}>
            Open a new room
          </button>
        </div>
      </Shell>
    );
  }
  if (!view) {
    return (
      <Shell>
        <div className="center" style={{ padding: 80 }}>
          <ElfAvatar kind="tinsel" size={96} />
          <p className="dim">Connecting the TV…</p>
        </div>
      </Shell>
    );
  }
  return (
    <Shell wide>
      <ConnectionBanner status={game.status} restartedAt={game.restartedAt} restored={view.restored} />
      <Toast message={game.error} onClose={game.clearError} />
      {view.phase === "lobby" && <Lobby view={view} send={game.send} />}
      {(view.phase === "board" || view.phase === "picking") && <Picking view={view} names={names} />}
      {view.phase === "reveal" && (
        <div className="game-grid">
          <div>
            <TurnTitle view={view} names={names} verb="The reveal" />
            <RevealTheatre key={view.turnIndex} view={view} names={names} />
            <div className="toolbar">
              <span />
              <button type="button" className="btn btn-ghost" onClick={() => game.send({ t: "next" })}>
                Skip to scores
              </button>
            </div>
          </div>
          <aside className="side">
            <ScorePanel view={view} />
          </aside>
        </div>
      )}
      {view.phase === "scores" && (
        <div className="stack" style={{ maxWidth: 760, margin: "0 auto" }}>
          <h2 className="center">{view.turn?.skipped ? "Turn skipped: the giftee didn't rank in time" : "Scores"}</h2>
          <ScorePanel view={view} />
          <div className="row" style={{ justifyContent: "center" }}>
            <button type="button" className="btn btn-primary btn-big" onClick={() => game.send({ t: "next" })}>
              Next giftee
            </button>
          </div>
        </div>
      )}
      {view.phase === "finale" && <Finale view={view} />}
      {view.phase !== "lobby" && view.phase !== "finale" && (
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 24 }}>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => game.send({ t: "drill" })} title="Snapshot this room to Netlify Blobs, close every socket with 1012, and rehydrate">
            <Icon name="restart" size={16} /> Restart drill
          </button>
        </div>
      )}
    </Shell>
  );
}

function Lobby({ view, send }: { view: ViewState; send: (m: ClientMessage) => void }) {
  const joinUrl = `${location.origin}/join/${view.code}`;
  const humans = view.seats.filter((s) => s.kind === "human");
  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="panel lobby">
        <QR text={joinUrl} />
        <div>
          <div className="eyebrow">Scan, or open {location.host}/join and type</div>
          <div className="tv-code" aria-label={`Room code ${view.code.split("").join(" ")}`}>
            {view.code}
          </div>
          <p className="dim" style={{ marginTop: 12 }}>
            {view.bandLabel} gifts. 2 to 8 players; the elves fill empty seats. Everyone takes a turn as the giftee.
          </p>
        </div>
      </div>
      <div>
        <div className="spread">
          <h2 style={{ margin: 0 }}>
            {humans.length === 0 ? "Waiting for players…" : `${humans.length} ${humans.length === 1 ? "player" : "players"} in`}
          </h2>
          <button type="button" className="btn btn-primary btn-big" disabled={humans.length === 0} onClick={() => send({ t: "start" })}>
            <Icon name="play" size={22} weight="fill" /> Start the game
          </button>
        </div>
        <div className="seats" style={{ marginTop: 16 }}>
          {humans.map((seat) => (
            <div key={seat.id} className={`seat${seat.connected ? "" : " off"}`}>
              <Avatar seat={seat} />
              <div>
                <div className="seat-name">{seat.name}</div>
                {seat.line && <div className="seat-line">“{seat.line}”</div>}
              </div>
              <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label={`Remove ${seat.name}`} onClick={() => send({ t: "kick", seatId: seat.id })}>
                <Icon name="close" size={14} />
              </button>
            </div>
          ))}
          <div className="seat">
            <ElfAvatar kind="tinsel" size={40} />
            <div>
              <div className="seat-name">Tinsel</div>
              <div className="seat-line">The AI elf. Learns from every reveal.</div>
            </div>
          </div>
        </div>
        {humans.length === 1 && <p className="dim" style={{ marginTop: 12 }}>Tip: it's best with 3 or more. With fewer, Sprig and Holly join in.</p>}
      </div>
    </div>
  );
}

function TurnTitle({ view, names, verb }: { view: ViewState; names: Map<string, ViewState["seats"][number]>; verb: string }) {
  const giftee = view.turn ? names.get(view.turn.gifteeId) : undefined;
  return (
    <div className="turn-head">
      <div className="giftee-card">
        {giftee && <Avatar seat={giftee} size={56} />}
        <div>
          <div className="eyebrow">
            {verb} · turn {view.turnIndex + 1} of {view.turnCount} · {view.bandLabel}
          </div>
          <h2>Gifts for {giftee?.name ?? "…"}</h2>
          {giftee?.line && <div className="dim">“{giftee.line}”</div>}
        </div>
      </div>
      <SealChip seal={view.turn?.elfSeal} />
    </div>
  );
}

function Picking({ view, names }: { view: ViewState; names: Map<string, ViewState["seats"][number]> }) {
  const turn = view.turn!;
  return (
    <div className="game-grid">
      <div>
        <TurnTitle view={view} names={names} verb="Secret picks" />
        <div className="board">
          {turn.board.map((card) => (
            <GiftCard key={card.id} card={card} big />
          ))}
        </div>
        <div className="spread" style={{ marginTop: 22 }}>
          <Envelopes view={view} names={names} />
          {view.phase === "picking" && <TimerRing remainingMs={view.timer.remainingMs} paused={view.timer.paused} totalMs={view.timer.kind === "grace" ? 15_000 : 30_000} />}
        </div>
        {view.timer.kind === "grace" && <p className="chip ribbon" style={{ marginTop: 12 }}>Extra time for the giftee to rank…</p>}
      </div>
      <aside className="side">
        <Notebook lines={view.notebook?.lines ?? []} title={`Tinsel's notes on ${names.get(turn.gifteeId)?.name ?? "them"}`} />
        <ScorePanel view={view} />
      </aside>
    </div>
  );
}

function ScorePanel({ view }: { view: ViewState }) {
  return (
    <div className="panel" style={{ padding: 18 }}>
      <HumansVsElf humans={view.humansVsElf.humans} elf={view.humansVsElf.elf} />
      <div style={{ marginTop: 14 }}>
        <Scoreboard view={view} />
      </div>
    </div>
  );
}

function Finale({ view }: { view: ViewState }) {
  const names = seatMap(view);
  const { humans, elf } = view.humansVsElf;
  useEffect(() => {
    celebrate("finale");
  }, []);
  return (
    <div className="stack" style={{ maxWidth: 900, margin: "0 auto", gap: 22 }}>
      <div className="panel center">
        <Icon name="trophy" size={56} weight="duotone" color="var(--color-primary)" />
        <h1 style={{ fontSize: "clamp(2rem,5vw,3.2rem)" }}>{humans >= elf ? "The humans know each other best!" : "Tinsel knows you better. Awkward."}</h1>
        <HumansVsElf humans={humans} elf={elf} />
        <p className="dim" style={{ marginTop: 14 }}>Check your phones: everyone has a private wish card to share with their Secret Santa (or their family).</p>
      </div>
      <div className="steps-strip" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {(view.awards ?? []).map((award) => {
          const seat = names.get(award.seatId);
          return (
            <div key={award.id} className="step-tile center">
              {seat && <Avatar seat={seat} size={56} />}
              <h3 style={{ marginTop: 10 }}>{award.title}</h3>
              <p style={{ fontWeight: 800, color: "var(--color-ink)" }}>{seat?.name}</p>
              <p>{award.detail}</p>
            </div>
          );
        })}
      </div>
      <div className="row" style={{ justifyContent: "center" }}>
        <button type="button" className="btn btn-primary btn-big" onClick={() => navigate("/host")}>
          New game, new room
        </button>
      </div>
    </div>
  );
}
