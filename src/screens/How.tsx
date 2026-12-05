import { useEffect, useState } from "react";
import { ElfAvatar, SealIcon } from "../art/Art.tsx";
import { PrivacyNote, Shell } from "../components/ui.tsx";
import { api, type Stats } from "../lib/api.ts";
import { ago, duration } from "../lib/format.ts";
import { sha256Hex } from "../lib/hash.ts";
import { onLinkClick } from "../lib/router.ts";

export function How() {
  const [stats, setStats] = useState<Stats>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .stats()
        .then((s) => {
          if (!alive) return;
          setStats(s);
          setFailed(false);
        })
        .catch(() => alive && setFailed(true));
    void load();
    const id = setInterval(load, 2_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const aiLabel: Record<string, string> = {
    gateway: "Gemini via AI Gateway",
    direct: "Gemini (local key)",
    off: "Heuristic elf",
    napping: "Napping (fallback)",
  };

  return (
    <Shell current="how">
      <section>
        <div className="eyebrow">Under the hood</div>
        <h1 style={{ fontSize: "clamp(2rem,4.5vw,3.2rem)" }}>Netlify Server is the referee</h1>
        <p className="lede dim" style={{ maxWidth: "62ch" }}>
          One long-running Node process holds every room in memory, runs the timers, keeps secret picks secret until the reveal, and keeps
          Tinsel's notebook. When Netlify restarts it, the game doesn't notice. These numbers are live.
        </p>
        <div className="tiles" aria-live="polite">
          <Tile k="Rooms open now" v={stats ? String(stats.rooms) : "…"} s={stats ? `${stats.partyRooms} parties · ${stats.soloRooms} solo` : failed ? "server unreachable" : ""} />
          <Tile k="Open WebSockets" v={stats ? String(stats.sockets) : "…"} s="TVs and phones, live" />
          <Tile k="This instance" v={stats ? `#${stats.instance}` : "…"} s={stats ? `up ${duration(stats.uptimeMs)} · replaced within ${duration(stats.replacedWithinMs)}` : ""} />
          <Tile k="Last snapshot" v={stats ? ago(stats.lastSnapshotAt, stats.serverNow) : "…"} s={stats ? `stored in ${stats.store === "blobs" ? "Netlify Blobs" : stats.store}` : ""} />
          <Tile k="Restarts survived" v={stats ? String(stats.global.restartsSurvived) : "…"} s={stats ? `${stats.roomsRestoredHere} rooms rehydrated by this instance` : ""} />
          <Tile k="Restart drills run" v={stats ? String(stats.global.drills) : "…"} s="snapshot → 1012 → rehydrate" />
          <Tile k="Tinsel's brain" v={stats ? aiLabel[stats.ai.mode] ?? stats.ai.mode : "…"} s={stats && stats.ai.ok > 0 ? `${stats.ai.ok} calls ok · last ${stats.ai.lastLatencyMs} ms` : "heuristic fallback always ready"} />
          <Tile k="Humans vs Elf, all time" v={stats ? `${stats.global.humanTurnsWon} – ${stats.global.elfTurnsWon}` : "…"} s={stats ? `${stats.global.games} parties · ${stats.global.soloGames} solo games` : ""} />
        </div>
      </section>

      <section className="prose">
        <h2>What runs where</h2>
        <div className="flow">
          <div className="flow-box"><strong>Phones + TV</strong>One WebSocket each. Reconnect on lock, network change and code 1012.</div>
          <div className="flow-box"><strong>Netlify CDN</strong>The React app, served as static files.</div>
          <div className="flow-box"><strong>Netlify Server</strong>Rooms, seats, 30-second timers, sealed picks and the elf notebook, all in memory.</div>
          <div className="flow-box"><strong>AI Gateway</strong>Tinsel's guesses and wish-card lines from Gemini. No API keys.</div>
          <div className="flow-box"><strong>Netlify Blobs</strong>Room snapshots, wish cards and these stats, scoped per deploy context.</div>
        </div>

        <h2>Restarts don't end the party</h2>
        <p>
          Netlify replaces every server instance at least once every 8 hours, and every deploy starts a new one. Before an instance stops,
          our shutdown hook freezes each room's clock, saves the room to Netlify Blobs and closes every socket with code 1012, which tells
          phones to reconnect at once. The next instance rehydrates a room the moment its players come back, with the same seats, the same
          sealed picks and the time that was left.
        </p>
        <pre className="code">
          <span className="k">import</span> {"{ onShutdown, getWebSockets, upgradeWebSocket }"} <span className="k">from</span> <span className="s">"@netlify/server"</span>;{"\n\n"}
          <span className="f">onShutdown</span>(<span className="k">async</span> ({"{ drained }"}) =&gt; {"{"}{"\n"}
          {"  "}<span className="c">// freeze clocks, snapshot every room to Netlify Blobs, close sockets with 1012</span>{"\n"}
          {"  "}<span className="k">await</span> hub.<span className="f">shutdown</span>();{"\n"}
          {"  "}<span className="k">await</span> drained;{"\n"}
          {"}"});{"\n\n"}
          app.<span className="f">get</span>(<span className="s">"/ws"</span>, (c) =&gt; {"{"}{"\n"}
          {"  "}<span className="k">const</span> {"{ socket, response }"} = <span className="f">upgradeWebSocket</span>(c.req.raw, {"{ idleTimeout: 20 }"});{"\n"}
          {"  "}hub.<span className="f">attach</span>(socket, meta);{"\n"}
          {"  "}<span className="k">return</span> response;{"\n"}
          {"}"});
        </pre>
        <p>
          Want to see it? Start a <a href="/solo" onClick={onLinkClick}>solo game</a>, open “Under the hood” and press “Restart this game's
          server”. It runs the same snapshot, close and rehydrate path for your room; real restarts show up in the counter above.
        </p>

        <h2>How the elf can't cheat</h2>
        <p>
          Tinsel picks before anyone's choice is revealed, and the server shows a SHA-256 hash of its pick and a random salt on screen
          straight away. At the reveal the pick and salt are published and your browser checks the hash itself. Tinsel only ever sees the
          board, its notebook (which fills in after each reveal) and the giftee's optional “This month I'm…” line.
        </p>
        <SealDemo />

        <h2>Tinsel's handicap (yes, we tuned it)</h2>
        <p>
          A perfect elf would be no fun. In party games Tinsel takes its own first choice 60% of the time and its second otherwise. After
          two wins in a row it eases off to 30%; after two losses it locks in at 85%. The first turn of every game is a cold guess. We aim
          for humans to win about 55 to 65% of turns, like a golf handicap.
        </p>

        <h2>Why the elf leans practical</h2>
        <p>
          Givers tend to optimise for the moment of unwrapping, while recipients care about how useful a gift is once they own it (Galak,
          Givi & Williams, 2016, <i>Current Directions in Psychological Science</i>). So Tinsel starts every guess from a practical prior and
          only moves away from it when your reveals say otherwise. It's also why the game exists: asking someone what they want feels
          awkward, so we turned asking into a game.
        </p>

        <h2>Credits</h2>
        <ul>
          <li>The gift-matching idea comes from the party game tradition, in particular GiftTRAP (Nick Kellet, 2006). Know-It-Elf adds live play, an AI rival and the wish card.</li>
          <li>Gift icons: Phosphor Icons (MIT). Fonts: Fredoka, Nunito and JetBrains Mono (SIL Open Font License).</li>
          <li>All other artwork and every sound is original; the sounds are synthesised in your browser.</li>
          <li>Built with React, Vite and Hono on Netlify Server, Netlify Blobs and Netlify AI Gateway.</li>
        </ul>

        <h2 id="privacy">Privacy</h2>
        <PrivacyNote />
      </section>
    </Shell>
  );
}

function Tile({ k, v, s }: { k: string; v: string; s?: string }) {
  return (
    <div className="tile">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      {s && <div className="s">{s}</div>}
    </div>
  );
}

function SealDemo() {
  const [pick, setPick] = useState("e02");
  const [salt, setSalt] = useState("3f7a9c1e");
  const [hash, setHash] = useState("");
  useEffect(() => {
    void sha256Hex(`${pick}:${salt}`).then(setHash);
  }, [pick, salt]);
  return (
    <div className="panel pine" style={{ padding: 18 }}>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <ElfAvatar kind="tinsel" size={48} />
        <div className="stack" style={{ flex: 1, gap: 10 }}>
          <div className="row">
            <label className="field" style={{ flex: 1, minWidth: 140 }}>
              <span className="faint" style={{ fontSize: "0.85rem", fontWeight: 800 }}>Tinsel's pick (card id)</span>
              <input className="input mono" value={pick} onChange={(e) => setPick(e.target.value)} />
            </label>
            <label className="field" style={{ flex: 1, minWidth: 140 }}>
              <span className="faint" style={{ fontSize: "0.85rem", fontWeight: 800 }}>Salt</span>
              <input className="input mono" value={salt} onChange={(e) => setSalt(e.target.value)} />
            </label>
          </div>
          <div className="row">
            <SealIcon size={30} />
            <span className="mono" style={{ wordBreak: "break-all", fontSize: "0.82rem" }}>sha256("{pick}:{salt}") = {hash}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
