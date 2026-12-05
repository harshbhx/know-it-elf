import { useCallback, useMemo, useState } from "react";
import type { ClientMessage, ViewState } from "../../shared/types.ts";
import { Avatar, ElfAvatar, Envelope } from "../art/Art.tsx";
import { ConnectionBanner, GiftCard, PickBoard, PrivacyNote, RankBadge, RankBoard, Shell, Toast, seatMap } from "../components/ui.tsx";
import { Icon } from "../components/Icon.tsx";
import { navigate, onLinkClick } from "../lib/router.ts";
import { clearSession, loadSession, saveSession } from "../lib/storage.ts";
import { unlockAudio } from "../lib/sound.ts";
import { useGame, useWakeLock } from "../lib/socket.ts";

export function Join({ code }: { code?: string }) {
  const session = code ? loadSession("player", code) : undefined;
  const [joined, setJoined] = useState<{ room: string; name: string; line: string } | undefined>(
    session?.seatToken && code ? { room: code, name: "", line: "" } : undefined,
  );
  const [room, setRoom] = useState(code ?? "");
  const [name, setName] = useState("");
  const [line, setLine] = useState("");

  if (joined) return <PlayerGame key={joined.room} {...joined} onLeave={() => setJoined(undefined)} />;

  const valid = /^[A-Za-z]{4,6}$/.test(room.trim());
  return (
    <Shell>
      <div className="panel" style={{ maxWidth: 520, margin: "16px auto" }}>
        <div className="row" style={{ marginBottom: 10 }}>
          <ElfAvatar kind="holly" size={56} />
          <div>
            <div className="eyebrow">Join a party</div>
            <h2 style={{ margin: 0 }}>Grab a seat</h2>
          </div>
        </div>
        <form
          className="stack"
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
            <label htmlFor="code">Room code (on the TV)</label>
            <input id="code" className="input code-input" inputMode="text" autoCapitalize="characters" autoComplete="off" maxLength={6} value={room} onChange={(e) => setRoom(e.target.value.replace(/[^a-z]/gi, "").toUpperCase())} placeholder="ABCD" />
          </div>
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input id="name" className="input" maxLength={14} value={name} onChange={(e) => setName(e.target.value)} placeholder="Leave blank for an elf name" autoComplete="nickname" />
          </div>
          <div className="field">
            <label htmlFor="line">This month I'm… (optional)</label>
            <input id="line" className="input" maxLength={40} value={line} onChange={(e) => setLine(e.target.value)} placeholder="learning to bake" />
            <span className="hint">Everyone sees it, and so does Tinsel. It's a hint, so keep it fun.</span>
          </div>
          <button type="submit" className="btn btn-primary btn-big" disabled={!valid}>
            Join the party
          </button>
        </form>
        <div style={{ marginTop: 14 }}>
          <PrivacyNote />
        </div>
      </div>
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
  useWakeLock(!!view && view.phase !== "finale");

  const leave = () => {
    clearSession("player", room);
    onLeave();
    navigate("/join", true);
  };

  if (game.fatal || game.bye) {
    return (
      <Shell>
        <div className="panel center" style={{ maxWidth: 480, margin: "30px auto" }}>
          <ElfAvatar kind="holly" size={72} />
          <h2>{game.bye ? "You've left the game" : "Can't join that room"}</h2>
          <p className="dim">{game.bye ?? game.fatal}</p>
          <button type="button" className="btn btn-primary" onClick={leave}>
            Join another room
          </button>
        </div>
      </Shell>
    );
  }
  if (!view) {
    return (
      <Shell>
        <div className="center" style={{ padding: 60 }}>
          <ElfAvatar kind="holly" size={84} />
          <p className="dim">{game.status === "offline" ? "No connection." : `Joining ${room}…`}</p>
          {game.status === "offline" && (
            <button type="button" className="btn btn-ghost" onClick={game.retry}>
              Try again
            </button>
          )}
        </div>
      </Shell>
    );
  }
  const me = view.you?.seatId;
  const mySeat = me ? names.get(me) : undefined;
  return (
    <Shell>
      <ConnectionBanner status={game.status} restartedAt={game.restartedAt} restored={view.restored} />
      <Toast message={game.error} onClose={game.clearError} />
      <div className="spread" style={{ marginBottom: 14 }}>
        <div className="row">
          {mySeat && <Avatar seat={mySeat} size={44} />}
          <div>
            <div style={{ fontWeight: 800 }}>{mySeat?.name}</div>
            <div className="faint mono">Room {view.code}</div>
          </div>
        </div>
        <span className="chip gold">{me ? view.scores[me] ?? 0 : 0} pts</span>
      </div>
      <PhoneBody view={view} me={me} names={names} send={game.send} onLeave={leave} />
    </Shell>
  );
}

function PhoneBody({ view, me, names, send, onLeave }: { view: ViewState; me?: string; names: ReturnType<typeof seatMap>; send: (m: ClientMessage) => void; onLeave: () => void }) {
  const turn = view.turn;
  const giftee = turn ? names.get(turn.gifteeId) : undefined;
  if (view.phase === "lobby") {
    return (
      <div className="panel center">
        <ElfAvatar kind="tinsel" size={80} />
        <h2>You're in!</h2>
        <p className="dim">Watch the TV. The host starts the game when everyone has joined.</p>
        <button type="button" className="btn-link" onClick={onLeave}>
          Leave this room
        </button>
      </div>
    );
  }
  if (view.phase === "finale") {
    const token = view.you?.cardToken;
    const mine = (view.awards ?? []).filter((a) => a.seatId === me);
    return (
      <div className="panel center stack">
        <h2>That's a wrap!</h2>
        {mine.map((a) => (
          <span key={a.id} className="chip gold" style={{ alignSelf: "center" }}>
            <Icon name="trophy" size={16} weight="fill" /> {a.title}
          </span>
        ))}
        {token ? (
          <a className="btn btn-primary btn-big" href={`/card/${token}`} onClick={onLinkClick}>
            Open my wish card
          </a>
        ) : (
          <p className="dim">Wrapping your wish card…</p>
        )}
        <button type="button" className="btn-link" onClick={onLeave}>
          Join another room
        </button>
      </div>
    );
  }
  if (!turn) return null;
  const isGiftee = turn.gifteeId === me;
  if (view.phase === "board") {
    return (
      <div className="panel center">
        <ElfAvatar kind="tinsel" size={72} />
        <h3>{isGiftee ? "It's your turn! Get ready to rank." : `Next up: gifts for ${giftee?.name}`}</h3>
        <p className="dim">Tinsel is sealing its guess…</p>
      </div>
    );
  }
  if (view.phase === "picking") {
    if (view.you?.locked) {
      return (
        <div className="panel center">
          <Envelope size={96} sealed />
          <h3>Sealed!</h3>
          <p className="dim">Watch the TV for the reveal.</p>
          {turn.mine?.pick && (
            <div style={{ maxWidth: 220, margin: "0 auto" }}>
              <GiftCard card={turn.board.find((c) => c.id === turn.mine!.pick)!} />
            </div>
          )}
        </div>
      );
    }
    if (isGiftee) {
      return (
        <div>
          <h2>Your turn: what would you want?</h2>
          <RankBoard board={turn.board} onSeal={(r) => send({ t: "rank", ...r })} />
        </div>
      );
    }
    return (
      <div>
        <h2>What would {giftee?.name} want?</h2>
        {giftee?.line && <p className="dim">They said: “{giftee.line}”</p>}
        <PickBoard board={turn.board} compact onSeal={(cardId) => send({ t: "pick", cardId })} />
      </div>
    );
  }
  if (view.phase === "reveal" || view.phase === "scores") {
    const reveal = turn.reveal;
    if (!reveal) {
      return (
        <div className="panel center">
          <h3>{turn.skipped ? "Turn skipped" : "Waiting for the next giftee…"}</h3>
        </div>
      );
    }
    const myPick = me ? reveal.picks[me] : undefined;
    const pts = me ? reveal.points[me] : undefined;
    const first = turn.board.find((c) => c.id === reveal.ranking.first)!;
    const rankOf = (id?: string) => (id === reveal.ranking.first ? 1 : id === reveal.ranking.second ? 2 : id === reveal.ranking.third ? 3 : id === reveal.ranking.coal ? "coal" : undefined);
    const myRank = rankOf(myPick);
    return (
      <div className="panel center stack">
        {isGiftee ? (
          <>
            <h2>Your friends' guesses are on the TV</h2>
            <p className="dim">Tinsel just added you to its notebook.</p>
          </>
        ) : (
          <>
            <h2>{pts === undefined ? "You didn't pick in time" : pts >= 3 ? "Nailed it!" : pts > 0 ? "Close!" : pts < 0 ? "Coal! Ouch." : "Missed it"}</h2>
            {myPick && (
              <div style={{ maxWidth: 220, margin: "0 auto" }}>
                <GiftCard card={turn.board.find((c) => c.id === myPick)!} badge={myRank ? <RankBadge rank={myRank} /> : undefined} coal={myRank === "coal"} />
              </div>
            )}
            {pts !== undefined && <p className="gold" style={{ fontWeight: 800, fontSize: "1.3rem" }}>{pts > 0 ? `+${pts}` : pts}{reveal.elfBeaters.includes(me!) ? " and +1 for beating the elf" : ""}</p>}
            <p className="dim">Their 1st choice was {first.name}.</p>
          </>
        )}
      </div>
    );
  }
  return null;
}
