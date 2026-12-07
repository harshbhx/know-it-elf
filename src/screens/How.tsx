import { useEffect, useState } from "react";
import photosJson from "../../data/photos.json" with { type: "json" };
import { TinselSeal } from "../components/Marks.tsx";
import { giftPhoto } from "../lib/photos.ts";
import { getItem } from "../../shared/deck.ts";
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
    // Every 5 s while the page is on screen; nothing while it's hidden, so an
    // open tab doesn't keep the server awake.
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const aiLabel: Record<string, string> = {
    gateway: "Gemini through AI Gateway",
    direct: "Gemini (local key)",
    off: "The heuristic elf",
    napping: "Napping (using the fallback)",
    resting: "Done for today (using the fallback)",
  };
  const n = (value: number, one: string, many = `${one}s`) => `${value.toLocaleString("en")} ${value === 1 ? one : many}`;

  return (
    <Shell current="how">
      <header className="how-head">
        <h1>Netlify Server is the referee</h1>
        <p className="lede">
          One long-running Node process holds every room in memory, runs the clocks, keeps secret picks secret until the reveal, and keeps Tinsel's
          notebook. When Netlify restarts it, the game carries on. The numbers below are live, refreshed every few seconds while you watch.
        </p>
      </header>

      {/* Not a live region: the numbers change every few seconds and would be read out each time. */}
      <section className="page spec" aria-labelledby="live-title">
        <h2 id="live-title">Live from the server</h2>
        <div role="status">
          {failed && !stats && <p className="banner">Can't reach the server right now. These numbers will fill in when it's back.</p>}
        </div>
        <dl className="spec-grid">
          <Spec
            k="Rooms open now"
            v={stats ? String(stats.rooms) : "…"}
            s={stats ? `${n(stats.partyRooms, "party", "parties")} and ${stats.soloRooms} solo` : ""}
          />
          <Spec k="Open WebSockets" v={stats ? String(stats.sockets) : "…"} s="TVs and phones, connected right now" />
          <Spec
            k="This instance"
            v={stats ? `#${stats.instance}` : "…"}
            s={stats ? `Up for ${duration(stats.uptimeMs)}, replaced within ${duration(stats.replacedWithinMs)}` : ""}
          />
          <Spec
            k="Last snapshot"
            v={stats ? ago(stats.lastSnapshotAt, stats.serverNow) : "…"}
            s={stats ? `Stored in ${stats.store === "blobs" ? "Netlify Blobs" : stats.store}` : ""}
          />
          <Spec
            k="Restarts survived"
            v={stats ? String(stats.global.restartsSurvived) : "…"}
            s={stats ? `${n(stats.roomsRestoredHere, "room")} rebuilt by this instance` : ""}
          />
          <Spec k="Restart drills run" v={stats ? String(stats.global.drills) : "…"} s="Snapshot, close with 1012, rebuild" />
          <Spec
            k="Tinsel's brain"
            v={stats ? (aiLabel[stats.ai.mode] ?? stats.ai.mode) : "…"}
            s={
              stats && stats.ai.ok > 0
                ? `${n(stats.ai.ok, "call")} answered, the last in ${stats.ai.lastLatencyMs} ms`
                : "The heuristic fallback is always ready"
            }
          />
          <Spec
            k="Turns won, all time"
            v={stats ? `${stats.global.humanTurnsWon} to ${stats.global.elfTurnsWon}` : "…"}
            s={
              stats
                ? `Humans first, then Tinsel, over ${n(stats.global.games, "party", "parties")} and ${n(stats.global.soloGames, "solo game")}`
                : ""
            }
          />
        </dl>
      </section>

      <div className="how-body">
        <article className="page prose">
          <h2 id="where">What runs where</h2>
          <dl className="where">
            <div>
              <dt>Phones and the TV</dt>
              <dd>One WebSocket each. They reconnect on screen lock, on a network change and on close code 1012.</dd>
            </div>
            <div>
              <dt>Netlify CDN</dt>
              <dd>The React app, served as static files. Every screen but the front page loads only when you open it.</dd>
            </div>
            <div>
              <dt>Netlify Server</dt>
              <dd>Rooms, seats, 30-second clocks, sealed picks and Tinsel's notebook, all in memory.</dd>
            </div>
            <div>
              <dt>AI Gateway</dt>
              <dd>Tinsel's guesses and wish-card lines from Gemini, with no API keys in the code.</dd>
            </div>
            <div>
              <dt>Netlify Blobs</dt>
              <dd>Room snapshots, wish cards and these numbers, kept separate for each deploy context.</dd>
            </div>
          </dl>

          <h2 id="restarts">Restarts don't end the party</h2>
          <p>
            Netlify replaces every server instance at least once every 8 hours, and every deploy starts a new one. Before an instance stops, our
            shutdown hook freezes each room's clock, saves the room to Netlify Blobs and closes every socket with code 1012, which tells phones to
            reconnect at once. The next instance rebuilds a room the moment its players come back, with the same seats, the same sealed picks and the
            time that was left.
          </p>
          <pre className="code">
            <span className="k">import</span> {"{ onShutdown, upgradeWebSocket }"} <span className="k">from</span>{" "}
            <span className="s">"@netlify/server"</span>;{"\n\n"}
            <span className="f">onShutdown</span>(<span className="k">async</span> ({"{ drained }"}) =&gt; {"{"}
            {"\n"}
            {"  "}
            <span className="c">// freeze clocks, snapshot every room to Netlify Blobs, close sockets with 1012</span>
            {"\n"}
            {"  "}
            <span className="k">await</span> hub.<span className="f">shutdown</span>();{"\n"}
            {"  "}
            <span className="k">await</span> drained;{"\n"}
            {"}"});{"\n\n"}
            app.<span className="f">get</span>(<span className="s">"/ws"</span>, (c) =&gt; {"{"}
            {"\n"}
            {"  "}
            <span className="k">const</span> {"{ socket, response }"} = <span className="f">upgradeWebSocket</span>(c.req.raw, {"{ idleTimeout: 20 }"}
            );{"\n"}
            {"  "}hub.<span className="f">attach</span>(socket, meta);{"\n"}
            {"  "}
            <span className="k">return</span> response;{"\n"}
            {"}"});
          </pre>
          <p>
            Want to see it? Start a{" "}
            <a href="/solo" onClick={onLinkClick}>
              solo game
            </a>
            , open "Under the hood" and press "Restart this game's server". It runs the same snapshot, close and rebuild path for your room. Real
            restarts show up in the numbers above.
          </p>

          <h2 id="seal">How the elf can't cheat</h2>
          <p>
            Tinsel picks before anyone's choice is revealed, and the server puts a SHA-256 hash of its pick and a random salt on screen straight away.
            At the reveal, the pick and salt are published and your browser checks the hash itself. Try it: change one character and the hash changes
            completely.
          </p>
          <SealDemo />
          <p>
            Tinsel only ever sees the board, its notebook (which fills in after each reveal) and the giftee's optional "This month I'm…" line. Never a
            name.
          </p>

          <h2 id="handicap">Tinsel's handicap</h2>
          <p>
            A perfect elf would be no fun. In party games Tinsel takes its own first choice 60% of the time and its second otherwise. After two wins
            in a row it eases off to 30%; after two losses it locks in at 85%. The first turn of every game is a cold guess. We aim for humans to win
            about 55 to 65% of turns, like a golf handicap.
          </p>

          <h2 id="practical">Why the elf leans practical</h2>
          <p>
            Givers tend to choose for the moment of unwrapping, while people judge a gift by how useful it is once they own it (Galak, Givi and
            Williams, 2016, <i>Current Directions in Psychological Science</i>). So Tinsel starts every guess from a practical lean and only moves
            away from it when your reveals say otherwise. It's also why the game exists: asking someone what they want feels awkward, so we made
            asking a game.
          </p>

          <h2 id="credits">Credits</h2>
          <ul className="credits">
            <li>
              The gift-matching idea comes from the party game tradition, in particular GiftTRAP (Nick Kellet, 2006). Know-It-Elf adds live play, an
              AI rival and the wish card.
            </li>
            <li>
              The design system follows Airbnb's, from the analysis on getdesign.md: the white canvas, photo-first cards, one red, one shadow. Nothing
              from Airbnb's brand ships.
            </li>
            <li>
              Photos: 100 gift photos and 5 scenes from Openverse, under CC0 and Creative Commons licences. Every photographer is credited{" "}
              <a href="#photos">below</a>.
            </li>
            <li>Icons: Lucide (ISC licence). Fonts: Figtree and JetBrains Mono (SIL Open Font Licence), self-hosted with Fontsource.</li>
            <li>
              Animated pieces (the seal check, the score counter, tap sparks, hold-to-delete and the shredder): React Bits by David Haz, used under
              its MIT and Commons Clause licence. Animation: Motion (MIT). Confetti: canvas-confetti (ISC).
            </li>
            <li>The logo, the marks, Tinsel's hat and every sound are original; the sounds are synthesised in your browser.</li>
            <li>Built with React, Vite and Hono on Netlify Server, Netlify Blobs and Netlify AI Gateway.</li>
          </ul>

          <h2 id="photos">Photo credits</h2>
          <p>
            Every photo was picked by hand from <a href="https://openverse.org">Openverse</a>, cropped to a square and resized. CC0 photos need no
            credit, but they get one anyway.
          </p>
          <PhotoCredits />

          <h2 id="privacy">Privacy</h2>
          <PrivacyNote />
        </article>
        <nav className="how-toc" aria-label="On this page">
          <h2>On this page</h2>
          <ul>
            <li>
              <a href="#where">What runs where</a>
            </li>
            <li>
              <a href="#restarts">Restarts don't end the party</a>
            </li>
            <li>
              <a href="#seal">How the elf can't cheat</a>
            </li>
            <li>
              <a href="#handicap">Tinsel's handicap</a>
            </li>
            <li>
              <a href="#practical">Why the elf leans practical</a>
            </li>
            <li>
              <a href="#credits">Credits</a>
            </li>
            <li>
              <a href="#photos">Photo credits</a>
            </li>
            <li>
              <a href="#privacy">Privacy</a>
            </li>
          </ul>
          <p>
            The full write-up, with diagrams, is in the <a href="/docs/">docs</a>.
          </p>
        </nav>
      </div>
    </Shell>
  );
}

function Spec({ k, v, s }: { k: string; v: string; s?: string }) {
  return (
    <div className="spec-item">
      <dt>{k}</dt>
      <dd>
        <span className="spec-v">{v}</span>
        {s && <span className="spec-s">{s}</span>}
      </dd>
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
    <div className="hash-demo">
      <TinselSeal size={48} />
      <div className="hash-demo-fields">
        <div className="field">
          <label htmlFor="seal-pick">Tinsel's pick (a gift's id)</label>
          <input id="seal-pick" className="input mono-input" value={pick} onChange={(e) => setPick(e.target.value)} spellCheck={false} />
        </div>
        <div className="field">
          <label htmlFor="seal-salt">Salt</label>
          <input id="seal-salt" className="input mono-input" value={salt} onChange={(e) => setSalt(e.target.value)} spellCheck={false} />
        </div>
        <p className="hash-out" aria-live="polite">
          <code>
            sha256("{pick}:{salt}") = {hash}
          </code>
        </p>
      </div>
    </div>
  );
}

interface Credit {
  title?: string | null;
  creator?: string | null;
  creator_url?: string | null;
  license: string;
  license_version?: string | null;
  license_url?: string | null;
  source: string;
  landing?: string | null;
  tone: string;
}
const PHOTOS = photosJson as unknown as { gifts: Record<string, Credit>; scenes: Record<string, Credit> };
const SOURCES: Record<string, string> = {
  flickr: "Flickr",
  wikimedia: "Wikimedia Commons",
  stocksnap: "StockSnap",
  wordpress: "the WordPress photo directory",
  nappy: "Nappy",
};
const SCENE_NAMES: Record<string, string> = {
  party: "Front page: the reveal",
  friends: "Front page: everyone guesses",
  presents: "Front page: hosting",
  tag: "Front page: rank in secret",
  wrapping: "Front page: the wish card",
};

function licence(c: Credit): string {
  if (c.license === "cc0") return "CC0";
  if (c.license === "pdm") return "Public Domain Mark";
  return `CC ${c.license.toUpperCase()}${c.license_version ? ` ${c.license_version}` : ""}`;
}

function clip(text: string, max = 56): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Every photo's title, photographer, licence and source, as Creative Commons asks. */
function PhotoCredits() {
  const rows = [
    ...Object.entries(PHOTOS.gifts).map(([id, c]) => ({ key: id, name: getItem(id)?.name ?? id, src: giftPhoto(id)?.src, c })),
    ...Object.entries(PHOTOS.scenes).map(([id, c]) => ({ key: id, name: SCENE_NAMES[id] ?? id, src: `/photos/${id}-640.webp`, c })),
  ];
  return (
    <ul className="photo-credits">
      {rows.map(({ key, name, src, c }) => (
        <li key={key}>
          <img src={src} alt="" width={56} height={56} loading="lazy" decoding="async" style={{ backgroundColor: c.tone }} />
          <span>
            <b>{name}</b>
            {c.landing ? <a href={c.landing}>{clip(c.title || "Photo")}</a> : clip(c.title || "Photo")}
            {c.creator ? <> by {c.creator_url ? <a href={c.creator_url}>{clip(c.creator, 32)}</a> : clip(c.creator, 32)}</> : null},{" "}
            {c.license_url ? <a href={c.license_url}>{licence(c)}</a> : licence(c)}, via {SOURCES[c.source] ?? c.source}
          </span>
        </li>
      ))}
    </ul>
  );
}
