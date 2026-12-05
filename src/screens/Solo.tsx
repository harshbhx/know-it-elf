import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { celebrate } from "../lib/celebrate.ts";
import type { ClientMessage } from "../../shared/types.ts";
import { ElfAvatar } from "../art/Art.tsx";
import {
  ConnectionBanner,
  GiftCard,
  HumansVsElf,
  Notebook,
  PickBoard,
  PrivacyNote,
  RankBoard,
  RevealTheatre,
  Scoreboard,
  SealChip,
  Shell,
  Toast,
  seatMap,
} from "../components/ui.tsx";
import { navigate, onLinkClick } from "../lib/router.ts";
import { clearSession, loadSession, saveSession } from "../lib/storage.ts";
import { unlockAudio } from "../lib/sound.ts";
import { useGame, useWakeLock } from "../lib/socket.ts";

const COPY = [
  { title: "Board 1 of 3: what would you want?", sub: "Tinsel knows nothing about you yet. Watch it guess cold." },
  { title: "Board 2 of 3: rank again", sub: "Tinsel has read your first reveal. Can it read you now?" },
  { title: "Board 3 of 3: now you guess", sub: "What would Nani want? Beat Tinsel to it." },
];

export function Solo() {
  const existing = loadSession("solo");
  const [started, setStarted] = useState(!!existing);
  const [name, setName] = useState("");
  const [line, setLine] = useState("");

  if (!started) {
    return (
      <Shell>
        <div className="panel" style={{ maxWidth: 620, margin: "20px auto" }}>
          <div className="row" style={{ marginBottom: 12 }}>
            <ElfAvatar kind="tinsel" size={64} />
            <div>
              <div className="eyebrow">Solo · about 4 minutes</div>
              <h2 style={{ margin: 0 }}>Teach the elf</h2>
            </div>
          </div>
          <p className="dim">
            You rank two boards of gifts while Tinsel, Sprig and Holly try to guess you. Tinsel starts with a blank notebook and learns from
            each reveal. Then you swap seats and try to beat Tinsel at guessing what Nani wants.
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              unlockAudio();
              setStarted(true);
            }}
          >
            <div className="field">
              <label htmlFor="solo-name">Your name (optional)</label>
              <input id="solo-name" className="input" maxLength={14} value={name} onChange={(e) => setName(e.target.value)} placeholder="We'll make one up" autoComplete="nickname" />
            </div>
            <div className="field">
              <label htmlFor="solo-line">This month I'm… (optional)</label>
              <input id="solo-line" className="input" maxLength={40} value={line} onChange={(e) => setLine(e.target.value)} placeholder="training for a marathon" />
              <span className="hint">Tinsel reads this. Keep it general, no personal details.</span>
            </div>
            <button type="submit" className="btn btn-primary btn-big">
              Start the game
            </button>
          </form>
          <div style={{ marginTop: 16 }}>
            <PrivacyNote />
          </div>
        </div>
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
  useWakeLock(true);

  if (game.fatal) {
    return (
      <Shell>
        <div className="panel center" style={{ maxWidth: 520, margin: "40px auto" }}>
          <h2>That game has ended</h2>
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
        </div>
      </Shell>
    );
  }

  if (!view) {
    return (
      <Shell>
        <div className="center" style={{ padding: "80px 0" }}>
          <ElfAvatar kind="tinsel" size={96} />
          <p className="dim">{game.status === "offline" ? "Can't reach the workshop." : "Waking the elves…"}</p>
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
  const turn = view.turn;
  const copy = COPY[Math.max(0, Math.min(2, view.turnIndex))]!;
  const nani = names.get("nani");
  const isLast = view.turnIndex >= view.turnCount - 1;

  return (
    <Shell wide>
      <ConnectionBanner status={game.status} restartedAt={game.restartedAt} restored={view.restored} />
      <Toast message={game.error} onClose={game.clearError} />
      {view.phase === "finale" ? (
        <Finale view={view} me={me} onAgain={() => { clearSession("solo"); onReset(); }} />
      ) : (
        <div className="game-grid">
          <div>
            <div className="turn-head">
              <div>
                <div className="eyebrow">{view.bandLabel} · solo</div>
                <h2>{copy.title}</h2>
                <p className="dim" style={{ margin: 0 }}>{copy.sub}</p>
              </div>
              <SealChip seal={turn?.elfSeal} />
            </div>

            {turn && view.phase === "board" && (
              <div className="board" aria-busy="true">
                {turn.board.map((card) => (
                  <GiftCard key={card.id} card={card} dimmed />
                ))}
              </div>
            )}

            {turn && view.phase === "picking" && turn.gifteeId === me && (
              <RankBoard board={turn.board} onSeal={(r) => send({ t: "rank", ...r })} disabled={view.you?.locked} />
            )}

            {turn && view.phase === "picking" && turn.gifteeId === "nani" && (
              <>
                {nani && (
                  <div className="panel" style={{ padding: 16, marginBottom: 14 }}>
                    <div className="row">
                      <ElfAvatar kind="nani" size={64} />
                      <div>
                        <div className="eyebrow">Giftee</div>
                        <h3 style={{ margin: 0 }}>Nani</h3>
                        <div className="dim">“{nani.line}”</div>
                      </div>
                    </div>
                  </div>
                )}
                {view.you?.locked ? (
                  <div className="lock-note">Sealed! Unwrapping…</div>
                ) : (
                  <PickBoard board={turn.board} onSeal={(cardId) => send({ t: "pick", cardId })} />
                )}
              </>
            )}

            {turn?.reveal && view.phase === "reveal" && (
              <>
                <RevealTheatre key={turn.index} view={view} names={names} mySeatId={me} onDone={() => setRevealDone(true)} />
                <div className="toolbar">
                  <span className="dim">{turn.index === 0 ? "Watch the notebook: Tinsel just learned something." : ""}</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-big"
                    onClick={() => {
                      setRevealDone(false);
                      send({ t: "next" });
                    }}
                    disabled={!revealDone && view.phaseElapsedMs < 6_000}
                  >
                    {isLast ? "See my wish card" : "Next board"}
                  </button>
                </div>
              </>
            )}
          </div>

          <aside className="side">
            <Notebook lines={view.notebook?.lines ?? []} title={turn?.gifteeId === "nani" ? "Tinsel's notes on Nani" : "Tinsel's notes on you"} />
            <div className="panel" style={{ padding: 16 }}>
              <h3>Scores</h3>
              <Scoreboard view={view} mySeatId={me} />
            </div>
            <UnderTheHood code={view.code} onDrill={() => send({ t: "drill" })} restarts={view.restartsSurvived} />
          </aside>
        </div>
      )}
    </Shell>
  );
}

function UnderTheHood({ code, onDrill, restarts }: { code: string; onDrill: () => void; restarts: number }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="panel pine" style={{ padding: 16 }} open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary style={{ cursor: "pointer", fontWeight: 800, display: "flex", gap: 8, alignItems: "center" }}>
        <Icon name="server" weight="duotone" /> Under the hood
      </summary>
      <p className="dim" style={{ fontSize: "0.9rem", marginTop: 10 }}>
        This game lives in the memory of one Netlify Server instance (room <span className="mono">{code}</span>). The button runs the real
        restart path: snapshot to Netlify Blobs, close your socket with code 1012, rehydrate when you reconnect.
      </p>
      <button type="button" className="btn btn-ghost btn-small" onClick={onDrill}>
        <Icon name="restart" size={18} /> Restart this game's server
      </button>
      {restarts > 0 && <p className="dim" style={{ fontSize: "0.85rem", marginTop: 8 }}>Survived {restarts} real restart{restarts === 1 ? "" : "s"}.</p>}
      <p style={{ marginTop: 8, fontSize: "0.85rem" }}>
        <a href="/how" onClick={onLinkClick}>Live server stats →</a>
      </p>
    </details>
  );
}

function Finale({ view, me, onAgain }: { view: NonNullable<ReturnType<typeof useGame>["state"]>; me?: string; onAgain: () => void }) {
  const token = view.you?.cardToken;
  const tinsel = view.scores["elf-tinsel"] ?? 0;
  const mine = me ? view.scores[me] ?? 0 : 0;
  const beatTheElf = view.humansVsElf.humans > 0;
  useEffect(() => {
    if (beatTheElf) celebrate("finale");
  }, [beatTheElf]);
  return (
    <div className="stack" style={{ maxWidth: 760, margin: "10px auto" }}>
      <div className="panel center">
        <ElfAvatar kind="tinsel" size={88} />
        <h2>{view.humansVsElf.humans > 0 ? "You beat the elf on Nani!" : "Tinsel read Nani better this time."}</h2>
        <p className="dim">
          Tinsel scored {tinsel} {tinsel === 1 ? "point" : "points"} reading you and Nani. You scored {mine} guessing for Nani. Imagine what
          your actual friends would do.
        </p>
        <HumansVsElf humans={view.humansVsElf.humans} elf={view.humansVsElf.elf} />
        <div className="cta" style={{ justifyContent: "center" }}>
          {token ? (
            <a className="btn btn-primary btn-big" href={`/card/${token}`} onClick={onLinkClick}>
              Open my wish card
            </a>
          ) : (
            <span className="chip">Wrapping your wish card…</span>
          )}
          <button type="button" className="btn btn-ghost btn-big" onClick={() => navigate("/host")}>
            Host a party with friends
          </button>
        </div>
        <button type="button" className="btn-link" onClick={onAgain}>
          Play solo again
        </button>
      </div>
    </div>
  );
}
