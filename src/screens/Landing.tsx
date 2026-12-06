import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from "react";
import deckJson from "../../data/deck.json" with { type: "json" };
import { Icon } from "../components/Icon.tsx";
import { CatalogPage, GiftTile, LETTERS, Shell } from "../components/ui.tsx";
import { CoalGlyph, CoalMark, PlayerDot, RankMark, TinselSeal, type AvatarColor, type Rank } from "../components/Marks.tsx";
import type { Card, Seat, Slot } from "../../shared/types.ts";
import { api, type MostWanted, type Stats } from "../lib/api.ts";
import { SLOT_NAMES } from "../lib/format.ts";
import { sha256Hex } from "../lib/hash.ts";
import type { IconName } from "../lib/icons.ts";
import { scenePhoto } from "../lib/photos.ts";
import { navigate, onLinkClick } from "../lib/router.ts";
import { saveJoinDraft } from "../lib/storage.ts";
import { unlockAudio } from "../lib/sound.ts";

// ── The demo: one round, played out on a real board ─────────────────────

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
const DEMO_COLORS = new Map<string, AvatarColor>([
  ["arjun", { bg: "var(--color-avatar-blue)", fg: "var(--color-on-dark)" }],
  ["riya", { bg: "var(--color-avatar-orange)", fg: "var(--color-ink)" }],
  ["dev", { bg: "var(--color-avatar-plum)", fg: "var(--color-on-dark)" }],
]);

/** What happens, in order. `at` is milliseconds after the demo starts. */
const BEATS: { at: number; caption: string }[] = [
  { at: 0, caption: "Maya is the giftee. Her friends each pick the gift they'd give her." },
  { at: 1500, caption: "Tinsel, the AI elf, locks in its guess before anything is revealed." },
  { at: 2900, caption: "Then Maya's ranking comes out, worst first. The coal: Dev loses a point." },
  { at: 4300, caption: "Her 3rd choice. Tinsel gets 1 point." },
  { at: 5500, caption: "Her 2nd choice. Riya gets 2." },
  { at: 6700, caption: "Her 1st choice. Arjun knew her best: 3 points." },
];
const PICKED_AT = [500, 800, 1100];

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function Demo() {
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
    const marks = [...PICKED_AT, ...BEATS.map((b) => b.at)].sort((a, b) => a - b);
    const start = 900;
    timers.current = marks.map((at) => window.setTimeout(() => setT(at), start + at));
    timers.current.push(window.setTimeout(() => setT(99_999), start + 7_400));
    return () => timers.current.forEach(clearTimeout);
  }, [run]);

  const beat = [...BEATS].reverse().find((b) => t >= b.at);
  const finished = t >= 99_999;
  const picked = (i: number) => t >= PICKED_AT[i]!;
  const sealed = t >= 1500;
  const coal = t >= 2900;
  const rankOf = (id: string): Rank | undefined =>
    id === "e02" && t >= 6700 ? 1 : id === "v01" && t >= 5500 ? 2 : id === "p01" && t >= 4300 ? 3 : undefined;

  return (
    <figure className="demo">
      <div className="demo-page">
        <CatalogPage title="Gifts for Maya" meta="Board 1 of 4. Around ₹1,500 each." aside={<TinselSeal size={36} title="Tinsel is playing" />}>
          <div className="board" role="list" aria-label="An example board">
            {DEMO_BOARD.map((card, i) => {
              const rank = rankOf(card.id);
              const isCoal = coal && card.id === "c01";
              const dots = [
                card.id === "e02" && picked(0) && <PlayerDot key="a" seat={ARJUN} colors={DEMO_COLORS} />,
                card.id === "v01" && picked(1) && <PlayerDot key="r" seat={RIYA} colors={DEMO_COLORS} />,
                card.id === "c01" && picked(2) && <PlayerDot key="d" seat={DEV} colors={DEMO_COLORS} />,
                card.id === "p01" && sealed && <TinselSeal key="t" chip />,
              ].filter(Boolean);
              return (
                <GiftTile
                  key={card.id}
                  card={card}
                  letter={LETTERS[i]}
                  listItem
                  note={rank ? `${["", "1st", "2nd", "3rd"][rank]} choice` : isCoal ? "coal" : undefined}
                  selected={!!rank}
                  coal={isCoal}
                  marks={rank ? <RankMark rank={rank} /> : isCoal ? <CoalMark /> : undefined}
                  dots={dots.length ? <>{dots}</> : undefined}
                />
              );
            })}
          </div>
        </CatalogPage>
      </div>
      <figcaption className="demo-caption">
        <span aria-live="polite">
          {finished ? "Arjun knew Maya best. Tinsel got her 3rd choice, and Dev picked the coal." : (beat?.caption ?? "One round of Know-It-Elf.")}
        </span>
        {finished && (
          <button type="button" className="btn btn-small btn-quiet" onClick={() => setRun((n) => n + 1)}>
            <Icon name="restart" size={16} /> Play it again
          </button>
        )}
      </figcaption>
    </figure>
  );
}

// ── The seal, with a real hash ──────────────────────────────────────────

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
      <p className="seal-demo-head">
        <TinselSeal size={36} /> Tinsel's guess for Maya
      </p>
      <dl className="seal-demo-sums">
        <div>
          <dt>Shown before the reveal</dt>
          <dd>
            <code>{sealed ? `${sealed.slice(0, 40)}…` : "…"}</code>
          </dd>
        </div>
        <div>
          <dt>
            Worked out by your browser after the reveal, from <code>{changed ? "v01" : "e02"}</code> and the salt
          </dt>
          <dd>
            <code className={ok ? "is-ok" : "is-bad"}>{now ? `${now.slice(0, 40)}…` : "…"}</code>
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
      <div>
        <button type="button" className="btn btn-small" onClick={() => setChanged(!changed)} aria-pressed={changed}>
          {changed ? "Put Tinsel's real guess back" : "What if Tinsel changed its guess?"}
        </button>
      </div>
    </div>
  );
}

// ── The deck ────────────────────────────────────────────────────────────

interface DeckItem {
  id: string;
  name: string;
  slot: Slot;
  icon: string;
  tiers: number[];
  tags: string[];
}
const DECK = (deckJson as unknown as { items: DeckItem[]; tiers: { INR: Record<string, number> } });
const KINDS = Object.keys(SLOT_NAMES) as Slot[];
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Every kind in turn, so the first row of "All gifts" shows the range of the deck. */
const MIXED: DeckItem[] = (() => {
  const byKind = KINDS.map((k) => DECK.items.filter((i) => i.slot === k));
  const out: DeckItem[] = [];
  for (let i = 0; out.length < DECK.items.length; i++) for (const list of byKind) if (list[i]) out.push(list[i]!);
  return out;
})();

function priceLine(tiers: number[]): string {
  const prices = tiers.map((t) => DECK.tiers.INR[String(t)]!).filter(Boolean);
  if (prices.length === 1) return `Around ${inr(prices[0]!)}`;
  return `${inr(Math.min(...prices))} to ${inr(Math.max(...prices))}`;
}

const cardOf = (item: DeckItem): Card => ({ id: item.id, name: item.name, slot: item.slot, icon: item.icon, tags: item.tags });
const itemById = new Map(DECK.items.map((item) => [item.id, item]));

function DeckBrowser({ favourites }: { favourites: Set<string> }) {
  const [kind, setKind] = useState<Slot | "all">("all");
  const [open, setOpen] = useState(false);
  const items = useMemo(() => (kind === "all" ? MIXED : DECK.items.filter((i) => i.slot === kind)), [kind]);
  const shown = open ? items : items.slice(0, 10);
  return (
    <>
      <div className="cats" role="group" aria-label="Kinds of gift">
        {(["all", ...KINDS] as const).map((k) => (
          <button
            key={k}
            type="button"
            className="cat"
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              setOpen(false);
            }}
          >
            <Icon name={k as IconName} size={24} stroke="fine" />
            {k === "all" ? "All gifts" : SLOT_NAMES[k]}
          </button>
        ))}
      </div>
      <ul className="deck-grid" aria-label={kind === "all" ? "Every gift" : `${SLOT_NAMES[kind]} gifts`}>
        {shown.map((item) => (
          <li key={item.id}>
            <GiftTile card={cardOf(item)} badge={favourites.has(item.id) ? FAVOURITE : undefined} />
            <span className="deck-price">{priceLine(item.tiers)}</span>
          </li>
        ))}
      </ul>
      {items.length > shown.length && (
        <div className="deck-more">
          <button type="button" className="btn" onClick={() => setOpen(true)}>
            Show all {items.length} {kind === "all" ? "gifts" : SLOT_NAMES[kind]!.toLowerCase()}
          </button>
        </div>
      )}
    </>
  );
}

// ── Join from the front page ────────────────────────────────────────────

/**
 * The Airbnb search bar, repurposed (DESIGN.md, "Join pill"): room code and
 * name, then the red orb. It hands the name to /join and joins straight away.
 */
function JoinPill() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const nameRef = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const room = code.trim().toUpperCase();
    if (!/^[A-Z]{4,6}$/.test(room)) {
      setError("Type the 4-letter room code from the TV.");
      return;
    }
    if (/[AEIOUY]/.test(room)) {
      setError("Room codes never have vowels. Check the code on the TV.");
      return;
    }
    unlockAudio();
    // With the name field on screen, join straight away; on a phone (no name
    // field here) /join asks for a name first, with the code filled in.
    if (nameRef.current?.offsetParent) saveJoinDraft({ room, name: name.trim() });
    navigate(`/join/${room}`);
  };
  return (
    <>
      <form className="join-pill" onSubmit={submit} aria-label="Join a party" noValidate>
        <label className="join-seg">
          <span>Room code</span>
          <input
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/[^a-z]/gi, "").toUpperCase());
              setError(undefined);
            }}
            placeholder="On the TV"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={6}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "join-error" : undefined}
          />
        </label>
        <label className="join-seg">
          <span>Your name</span>
          <input
            ref={nameRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Or get an elf name"
            maxLength={14}
            autoComplete="nickname"
          />
        </label>
        <button type="submit" className="join-orb" aria-label="Join the party">
          <Icon name="arrow" size={20} />
          <span>Join</span>
        </button>
      </form>
      {error && (
        <p className="join-error" id="join-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

// ── What giftees actually want (live, from the server) ──────────────────

/** Shown once enough boards have been revealed for the counts to mean something. */
const MIN_BOARDS = 5;
/** Airbnb's "Guest favourite", for gifts (DESIGN.md, Marks). */
const FAVOURITE = "Giftee favourite";

function WantedSection({ data }: { data: MostWanted }) {
  const wanted = data.wanted.filter((w) => itemById.has(w.id));
  const coal = data.coal.filter((c) => itemById.has(c.id));
  return (
    <section className="section wrap" aria-labelledby="wanted-title">
      <div className="section-head">
        <div>
          <h2 id="wanted-title">What giftees actually want</h2>
          <p>
            The game server counts every reveal from every party and solo game: {data.boards.toLocaleString("en")} boards ranked so far. These gifts
            get ranked highest when they come up.
          </p>
        </div>
      </div>
      <ul className="deck-grid wanted-grid">
        {wanted.map((w, i) => (
          <li key={w.id}>
            <GiftTile card={cardOf(itemById.get(w.id)!)} badge={i < 3 ? FAVOURITE : undefined} />
            <span className="deck-price">
              {w.first > 0 ? `Ranked 1st on ${w.first} of ${w.shown} boards` : `In the top three on ${w.top3} of ${w.shown} boards`}
            </span>
          </li>
        ))}
      </ul>
      {coal.length > 0 && (
        <p className="wanted-coal">
          <CoalGlyph size={24} />
          <span>
            <b>Most often the coal:</b> {coal.map((c) => c.name.toLowerCase()).join(", ")}.
          </span>
        </p>
      )}
    </section>
  );
}

// ── The page ────────────────────────────────────────────────────────────

const FAQ: { q: string; a: string }[] = [
  {
    q: "Do we need accounts or an app?",
    a: "No. Open the site on a TV or laptop to host, and everyone joins from their phone's browser with a room code or the QR code. No sign-up, nothing to install.",
  },
  {
    q: "How many people can play?",
    a: "Two to eight. Everyone takes a turn as the giftee. With fewer than three players, two helper elves, Sprig and Holly, join in to guess.",
  },
  {
    q: "What does Tinsel actually see?",
    a: "Only the gift board, the rankings once they're revealed, and the optional “This month I'm…” line. Never anyone's name. If the AI is slow or offline, Tinsel falls back to its own rules and the game carries on.",
  },
  {
    q: "Can I play on my own?",
    a: "Yes. Solo mode takes about four minutes: you teach Tinsel your taste over two boards, then try to beat it at guessing what Nani, a grandmother, would want.",
  },
  {
    q: "Where do the gifts come from?",
    a: "A deck of 100 brand-free gifts in seven kinds, priced for Indian and global budgets. Every photo is openly licensed, and each one is credited.",
  },
  {
    q: "Is my wish card private?",
    a: "It's a private link that only works for people you share it with. You can delete it any time, and everything is deleted on 31 January 2027.",
  },
];

const STEPS = [
  {
    title: "Rank in secret",
    body: "The giftee picks a 1st, 2nd and 3rd choice from eight gifts on their phone, and can mark one as coal: the gift they'd hate.",
    photo: "tag",
  },
  {
    title: "Everyone guesses",
    body: "Everyone else picks the one gift they'd give. Nobody sees anyone's pick until the reveal.",
    photo: "friends",
  },
  {
    title: "Tinsel guesses too",
    body: "The AI elf locks in its guess first and shows a fingerprint of it on the TV, so it can't change its mind later.",
  },
  {
    title: "The reveal",
    body: "Coal first, then 3rd, 2nd and 1st. Guess their 1st choice for 3 points, 2nd for 2, 3rd for 1. Picking the coal costs a point.",
    photo: "party",
  },
] as const;

export function Landing() {
  const [stats, setStats] = useState<Stats>();
  const [wanted, setWanted] = useState<MostWanted>();
  useEffect(() => {
    api
      .stats()
      .then(setStats)
      .catch(() => undefined);
    api
      .mostWanted()
      .then(setWanted)
      .catch(() => undefined);
  }, []);
  const showWanted = !!wanted && wanted.boards >= MIN_BOARDS && wanted.wanted.length >= 3;
  const favourites = useMemo(() => new Set(showWanted ? wanted!.wanted.slice(0, 3).map((w) => w.id) : []), [wanted, showWanted]);
  const g = stats?.global;
  const tally = g && g.humanTurnsWon + g.elfTurnsWon > 0 ? g : undefined;
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    unlockAudio();
    onLinkClick(e);
  };

  return (
    <Shell>
      <section className="hero wrap">
        <div className="hero-copy">
          <h1>Find out who really knows you</h1>
          <p className="lede">
            A holiday party game for 2 to 8 friends and one AI elf. You secretly rank the gifts you'd actually want. Your friends guess, and so does
            Tinsel, the elf. The reveal shows who knows you best, and you leave with a wish list they've double-checked.
          </p>
          <div className="cta">
            <a className="btn btn-primary btn-big" href="/solo" onClick={go}>
              Play solo now
            </a>
            <a className="btn btn-big" href="/host" onClick={go}>
              <Icon name="host" size={20} /> Host a party on a TV
            </a>
          </div>
          <JoinPill />
          <p className="hero-fine">A solo game takes about four minutes. No sign-up, nothing to install.</p>
        </div>
        <Demo />
      </section>

      <section className="section wrap" aria-labelledby="round-title">
        <div className="section-head">
          <div>
            <h2 id="round-title">How a round works</h2>
            <p>Every player takes a turn as the giftee. A round takes about two minutes, and the TV runs the show.</p>
          </div>
        </div>
        <ol className="steps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="step">
              <div className="step-photo">
                {"photo" in step ? (
                  <img {...scenePhoto(step.photo)} sizes="(min-width: 1128px) 300px, (min-width: 744px) 45vw, 80vw" alt="" loading="lazy" />
                ) : (
                  <div className="step-elf" aria-hidden="true">
                    <TinselSeal size={72} />
                    <code>sha256 e3b9a41c…</code>
                  </div>
                )}
                <span className="step-num">Step {i + 1}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section wrap" aria-labelledby="deck-title">
        <div className="section-head">
          <div>
            <h2 id="deck-title">100 gifts, no brands</h2>
            <p>Every board deals eight of these at one budget. Practical things, experiences, treats and a few wildcards, for Indian and global budgets.</p>
          </div>
        </div>
        <DeckBrowser favourites={favourites} />
      </section>

      {showWanted && <WantedSection data={wanted!} />}

      <section className="section wrap" aria-labelledby="seal-title">
        <div className="split seal-split">
          <div>
            <h2 id="seal-title">The elf can't peek</h2>
            <p>
              Tinsel guesses before anyone's pick is revealed, and the TV shows a fingerprint of that guess straight away: the SHA-256 hash of the gift
              and a secret salt. After the reveal, the salt is published and your browser works the fingerprint out again. If Tinsel had changed its
              mind, they wouldn't match.
            </p>
            <p>
              Tinsel learns your group as you play, from what each reveal shows. It plays with a small handicap, so the humans win most turns.{" "}
              <a href="/how" onClick={onLinkClick}>
                How it's built
              </a>
            </p>
          </div>
          <SealDemo />
        </div>
        {tally && (
          <div className="stats-band" aria-label="Live from the game server">
            <p className="stat">
              <b>{tally.humanTurnsWon.toLocaleString("en")}</b>
              <span>Turns won by humans</span>
            </p>
            <p className="stat">
              <b>{tally.elfTurnsWon.toLocaleString("en")}</b>
              <span>Turns won by Tinsel</span>
            </p>
            <p className="stat">
              <b>{tally.games.toLocaleString("en")}</b>
              <span>Parties played</span>
            </p>
            <p className="stat">
              <b>{tally.soloGames.toLocaleString("en")}</b>
              <span>Solo games</span>
            </p>
          </div>
        )}
      </section>

      <section className="section wrap" aria-labelledby="card-title">
        <div className="split">
          <div className="split-photo">
            <img {...scenePhoto("wrapping")} sizes="(min-width: 744px) 50vw, 100vw" alt="" loading="lazy" />
          </div>
          <div>
            <h2 id="card-title">Leave with a wish list that's been double-checked</h2>
            <p>Every giftee gets a private wish card at the end. Send it to your Secret Santa, or keep it for your birthday.</p>
            <ul className="ticks">
              <li>
                <Icon name="success" size={20} /> Your top three, and the gift you'd rather not get
              </li>
              <li>
                <Icon name="success" size={20} /> What your friends got wrong about you
              </li>
              <li>
                <Icon name="success" size={20} /> Tinsel's one-line read on your taste
              </li>
              <li>
                <Icon name="success" size={20} /> A private link you can share, or delete with one long press
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section wrap" aria-labelledby="faq-title">
        <div className="section-head">
          <h2 id="faq-title">Questions, answered</h2>
        </div>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <Icon name="expand" size={20} />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <div className="band">
          <img {...scenePhoto("presents")} sizes="(min-width: 1280px) 1232px, 100vw" alt="" loading="lazy" />
          <div className="band-copy">
            <h2>Hosting this year?</h2>
            <p>Put Know-It-Elf on the TV, hand out the room code, and find out who's been paying attention.</p>
            <a className="btn" href="/host" onClick={go}>
              <Icon name="host" size={20} /> Host a party on a TV
            </a>
          </div>
        </div>
      </section>
    </Shell>
  );
}
