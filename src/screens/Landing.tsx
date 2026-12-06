import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { CatalogPage, GiftTile, LETTERS, Shell } from "../components/ui.tsx";
import { CoalCross, CoalGlyph, FoilSeal, LoopGlyph, RankLoop, Sticker, type Rank, type StickerColor } from "../components/Marks.tsx";
import type { Card, Seat } from "../../shared/types.ts";
import { api, type Stats } from "../lib/api.ts";
import { sha256Hex } from "../lib/hash.ts";
import { navigate, onLinkClick } from "../lib/router.ts";
import { unlockAudio } from "../lib/sound.ts";
import { saveSession } from "../lib/storage.ts";

// ── The catalog demo: one round, played out on a real board ─────────────

const DEMO_BOARD: Card[] = [
  { id: "p01", name: "Insulated steel bottle", slot: "practical", icon: "Droplet", tags: [] },
  { id: "e02", name: "Pottery class for two", slot: "experience", icon: "Amphora", tags: [] },
  { id: "w08", name: "Instant camera + film", slot: "wildcard", icon: "Camera", tags: [] },
  { id: "t03", name: "Gourmet tea sampler", slot: "treat", icon: "Leaf", tags: [] },
  { id: "p04", name: "Noise-cancelling earbuds", slot: "practical", icon: "Headphones", tags: [] },
  { id: "v01", name: "Bookstore voucher", slot: "voucher", icon: "Library", tags: [] },
  { id: "c01", name: "Scented candle trio", slot: "cozy", icon: "Flame", tags: [] },
  { id: "s02", name: "Photo frame with a group photo", slot: "safe", icon: "Image", tags: [] },
];

const seat = (id: string, name: string): Seat => ({ id, name, kind: "human", connected: true, joinedAt: 0 });
const ARJUN = seat("arjun", "Arjun");
const RIYA = seat("riya", "Riya");
const DEV = seat("dev", "Dev");
const DEMO_COLORS = new Map<string, StickerColor>([
  ["arjun", { bg: "var(--color-sticker-blue)", fg: "var(--color-page)" }],
  ["riya", { bg: "var(--color-sticker-orange)", fg: "var(--color-fir-deep)" }],
  ["dev", { bg: "var(--color-sticker-purple)", fg: "var(--color-page)" }],
]);

/** What happens, in order. `at` is milliseconds after the demo starts. */
const BEATS: { at: number; caption: string }[] = [
  { at: 0, caption: "Maya is the giftee. Her friends each stick a dot on the gift they'd give her." },
  { at: 1500, caption: "Tinsel, the elf, seals its guess before anything is revealed." },
  { at: 2900, caption: "Then Maya's own marks come out, worst first. The coal: Dev loses a point." },
  { at: 4300, caption: "Her 3rd choice. Tinsel gets 1 point." },
  { at: 5500, caption: "Her 2nd choice. Riya gets 2." },
  { at: 6700, caption: "Her 1st choice. Arjun knew her best: 3 points." },
];
const STICKER_AT = [500, 800, 1100];

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function CatalogDemo() {
  const [t, setT] = useState(-1);
  const [run, setRun] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    timers.current.forEach(clearTimeout);
    if (prefersReducedMotion()) {
      setT(99_999);
      return;
    }
    setT(-1);
    const marks = [...STICKER_AT, ...BEATS.map((b) => b.at)].sort((a, b) => a - b);
    const start = 700;
    timers.current = marks.map((at) => window.setTimeout(() => setT(at), start + at));
    timers.current.push(window.setTimeout(() => setT(99_999), start + 7_400));
    return () => timers.current.forEach(clearTimeout);
  }, [run]);

  const beat = [...BEATS].reverse().find((b) => t >= b.at);
  const finished = t >= 99_999;
  const stuck = (i: number) => t >= STICKER_AT[i]!;
  const sealed = t >= 1500;
  const coal = t >= 2900;
  const rankOf = (id: string): Rank | undefined =>
    id === "e02" && t >= 6700 ? 1 : id === "v01" && t >= 5500 ? 2 : id === "p01" && t >= 4300 ? 3 : undefined;

  return (
    <figure className="demo">
      <CatalogPage title="Gifts for Maya" meta="Board 1 of 4. Around ₹1,500 each." className="demo-page">
        <div className="board" role="list" aria-label="An example board">
          {DEMO_BOARD.map((card, i) => {
            const rank = rankOf(card.id);
            const isCoal = coal && card.id === "c01";
            const stickers = [
              card.id === "e02" && stuck(0) && <Sticker key="a" seat={ARJUN} colors={DEMO_COLORS} />,
              card.id === "v01" && stuck(1) && <Sticker key="r" seat={RIYA} colors={DEMO_COLORS} />,
              card.id === "c01" && stuck(2) && <Sticker key="d" seat={DEV} colors={DEMO_COLORS} />,
            ].filter(Boolean);
            const seal = sealed && card.id === "p01";
            return (
              <GiftTile
                key={card.id}
                card={card}
                letter={LETTERS[i]}
                selected={!!rank}
                coal={isCoal}
                marks={
                  <>
                    {rank && <RankLoop seed={card.id} rank={rank} />}
                    {isCoal && <CoalCross seed={card.id} />}
                    {(stickers.length > 0 || seal) && (
                      <span className="stickers">
                        {seal && <FoilSeal size={40} stamp />}
                        {stickers}
                      </span>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      </CatalogPage>
      <figcaption className="demo-caption">
        <span aria-live="polite">
          {finished
            ? "Arjun knew Maya best. Tinsel got her 3rd choice, and Dev picked the coal."
            : (beat?.caption ?? "A round of Know-It-Elf, on one page.")}
        </span>
        {finished && (
          <button type="button" className="btn-link" onClick={() => setRun((n) => n + 1)}>
            <Icon name="restart" size={18} /> Play it again
          </button>
        )}
      </figcaption>
    </figure>
  );
}

// ── The seal, explained with a real hash ────────────────────────────────

const SALT = "7f3a9c51";

function SealDemo() {
  const [changed, setChanged] = useState(false);
  const [sealed, setSealed] = useState("");
  const [now, setNow] = useState("");
  useEffect(() => {
    void sha256Hex(`e02:${SALT}`).then(setSealed);
  }, []);
  useEffect(() => {
    void sha256Hex(`${changed ? "v01" : "e02"}:${SALT}`).then(setNow);
  }, [changed]);
  const ok = sealed !== "" && sealed === now;
  return (
    <div className="seal-demo">
      <div className="seal-demo-art" aria-hidden="true">
        <FoilSeal size={148} />
      </div>
      <dl className="seal-demo-sums">
        <div>
          <dt>Shown before the reveal</dt>
          <dd>
            <code>{sealed ? `${sealed.slice(0, 32)}…` : "…"}</code>
          </dd>
        </div>
        <div>
          <dt>
            Your browser, after the reveal, from <code>{changed ? "v01" : "e02"}</code> and the salt
          </dt>
          <dd>
            <code className={ok ? "is-ok" : "is-bad"}>{now ? `${now.slice(0, 32)}…` : "…"}</code>
          </dd>
        </div>
      </dl>
      <p className={`seal-verdict ${ok ? "is-ok" : "is-bad"}`} aria-live="polite">
        {ok ? (
          <>
            <Icon name="verified" size={20} /> They match: Tinsel's guess was the pottery class all along.
          </>
        ) : (
          <>
            <Icon name="warning" size={20} /> They don't match. Changing one letter of the guess breaks the seal.
          </>
        )}
      </p>
      <button type="button" className="btn btn-on-fir btn-small-on-fir" onClick={() => setChanged(!changed)} aria-pressed={changed}>
        {changed ? "Put Tinsel's real guess back" : "What if Tinsel changed its guess?"}
      </button>
    </div>
  );
}

// ── The page ────────────────────────────────────────────────────────────

export function Landing() {
  const [stats, setStats] = useState<Stats>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    api
      .stats()
      .then(setStats)
      .catch(() => undefined);
  }, []);

  const host = async () => {
    unlockAudio();
    setBusy(true);
    setError(undefined);
    try {
      const { code, hostToken } = await api.createRoom();
      saveSession("host", { room: code, hostToken }, true);
      navigate(`/host/${code}`);
    } catch (e) {
      setError(`Couldn't open a room: ${(e as Error).message}. Try again in a moment.`);
      setBusy(false);
    }
  };

  const g = stats?.global;
  const tally = useMemo(() => (g && g.humanTurnsWon + g.elfTurnsWon > 0 ? g : undefined), [g]);

  return (
    <Shell>
      <section className="hero">
        <div className="hero-copy">
          <h1>Circle what you want. See who knew.</h1>
          <p className="lede">
            A holiday party game for 2 to 8 friends and one AI elf. You secretly circle the gifts you'd actually want. Everyone else guesses, and so
            does Tinsel, the elf. The reveal shows who really knows you, and you leave with a wish list your friends have double-checked.
          </p>
          <div className="cta">
            <a
              className="btn btn-primary btn-big"
              href="/solo"
              onClick={(e) => {
                unlockAudio();
                onLinkClick(e);
              }}
            >
              Play solo now
            </a>
            <button type="button" className="btn btn-on-fir btn-big" onClick={host} disabled={busy}>
              <Icon name="host" size={22} /> {busy ? "Opening a room…" : "Host a party on a TV"}
            </button>
          </div>
          <p className="join-line">
            <Icon name="join" size={18} /> Got a room code?{" "}
            <a href="/join" onClick={onLinkClick}>
              Join from your phone
            </a>
          </p>
          {error && (
            <p role="alert" className="banner">
              {error}
            </p>
          )}
          <p className="hero-fine">A solo game takes about four minutes. No sign-up, nothing to install.</p>
        </div>
        <CatalogDemo />
      </section>

      <section className="round page" aria-labelledby="round-title">
        <h2 id="round-title">How a round goes</h2>
        <ol className="round-steps">
          <li>
            <span className="round-art" aria-hidden="true">
              <LoopGlyph size={44} seed="step-1" />
              <CoalGlyph size={30} />
            </span>
            <h3>Circle three, cross out one</h3>
            <p>
              One player is the giftee. On their phone, they circle their 1st, 2nd and 3rd choice from eight gifts, and can cross out the one they'd
              hate. Nobody sees it.
            </p>
          </li>
          <li>
            <span className="round-art" aria-hidden="true">
              <Sticker seat={ARJUN} colors={DEMO_COLORS} size={30} pressed={false} />
              <Sticker seat={RIYA} colors={DEMO_COLORS} size={30} pressed={false} />
              <FoilSeal size={34} />
            </span>
            <h3>Everyone guesses</h3>
            <p>Everyone else sticks a dot on the one gift they'd give. Tinsel guesses too, and seals its guess before anything is revealed.</p>
          </li>
          <li>
            <span className="round-art points-art" aria-hidden="true">
              <span className="is-plus">+3</span>
              <span className="is-plus">+2</span>
              <span className="is-plus">+1</span>
              <span className="is-minus">−1</span>
            </span>
            <h3>The reveal</h3>
            <p>
              Coal first, then 3rd, 2nd and 1st. Guessing their 1st choice scores 3, the 2nd scores 2, the 3rd scores 1, and the coal costs a point.
            </p>
          </li>
          <li>
            <span className="round-art" aria-hidden="true">
              <span className="slip">
                <span />
                <span />
                <span />
              </span>
            </span>
            <h3>Keep the list</h3>
            <p>Every giftee gets a private wish card: what they want, what they don't, and what their friends got wrong. Share it or delete it.</p>
          </li>
        </ol>
      </section>

      <section className="seal-section" aria-labelledby="seal-title">
        <div className="seal-copy">
          <h2 id="seal-title">The elf can't peek</h2>
          <p>
            Tinsel guesses before anyone's pick is revealed, and the screen shows a fingerprint of that guess straight away: the SHA-256 hash of the
            gift and a secret salt. After the reveal, the salt is published and your browser works the fingerprint out again. If Tinsel had changed
            its mind, they wouldn't match.
          </p>
          <p>
            Tinsel learns your group as you play, from what each reveal shows. It also plays with a small handicap, so the humans win most turns.
            {tally && (
              <>
                {" "}
                So far, humans have won {tally.humanTurnsWon.toLocaleString("en")} turns and Tinsel {tally.elfTurnsWon.toLocaleString("en")}.
              </>
            )}
          </p>
          <p>
            <a href="/how" onClick={onLinkClick}>
              How Netlify Server runs the game
            </a>
          </p>
        </div>
        <SealDemo />
      </section>
    </Shell>
  );
}
