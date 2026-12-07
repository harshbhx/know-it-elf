<p align="center">
  <a href="https://elf.byharsh.cv"><img src="docs/images/readme/intro.gif" alt="From the film: on a dark stage three presents unwrap one after another, into scented candles, fuzzy socks and a learn-to-juggle kit; beside each one a friend's speech bubble says Oh, thanks!, I love them! or You shouldn't have..., and the game's coal mark stamps the photo grey. The camera pulls back on all three, then a white page opens onto a board of eight presents that unwrap into gifts while the giftee's top three land." width="100%"></a>
</p>

# Know-It-Elf

> **Find out who really knows you.**

A holiday party game for 2 to 8 friends and one AI elf. One player secretly ranks the gifts they'd actually want from a board of eight. Everyone else guesses on their phones, and so does Tinsel, the elf, who locks in its guess before anything is revealed. The reveal shows who knows you best, and everyone leaves with a wish list the group has double-checked.

**Play it:** [elf.byharsh.cv](https://elf.byharsh.cv) (solo takes about four minutes, or host a party on a TV). **Docs:** [elf.byharsh.cv/docs](https://elf.byharsh.cv/docs/). No sign-up, nothing to install.

[![CI](https://github.com/harshbhx/know-it-elf/actions/workflows/ci.yml/badge.svg)](https://github.com/harshbhx/know-it-elf/actions/workflows/ci.yml) [![CodeQL](https://github.com/harshbhx/know-it-elf/actions/workflows/codeql.yml/badge.svg)](https://github.com/harshbhx/know-it-elf/actions/workflows/codeql.yml) [![Status](https://elf-status.byharsh.cv/badge.svg)](https://elf-status.byharsh.cv)

Built for [Netlify Unwrapped 2026](https://www.netlify.com/unwrapped/) (Week 1, Gifting) on **Netlify Server**.

<!-- github-only -->
<div align="center">

<img src="docs/images/readme/film.gif" width="92%" alt="From the film, recorded from the real game: the room code BZJC flies from the TV into a phone that joins; the giftee ranks a top three on a phone while the picks land on a podium; the TV unwraps every pick while a card fills in the points, 3, 2 and 1, and Tinsel's sealed guess is checked against its fingerprint: same guess; a wish card scrolls on a phone beside the TV's finale.">

<sub><b><a href="https://youtu.be/CnqWwSV_pKw">Watch the film on YouTube</a>, 1 min 55 s.</b> Recorded from the real game with scripted players, with captions and three voices: a narrator, Tinsel and Netlify Server.</sub>

</div>
<!-- /github-only -->

![The front page: "Find out who really knows you", two buttons, and a board of gift photos where a round plays out with rank badges, avatars and Tinsel's sealed guess](docs/images/landing.webp)

## Why

Unwanted gifts are a yearly ritual, and the reason is well documented: givers choose for the moment of unwrapping, while people judge a gift by how useful it is once they own it ([Galak, Givi and Williams, 2016](https://doi.org/10.1177/0963721416656937)). The fix is to ask, but asking feels awkward. So Know-It-Elf turns asking into a game, and the game leaves behind a wish list your friends have checked.

## How a round works

| Step | What happens |
|---|---|
| **1. Rank in secret** | One player is the giftee. A board of eight brand-free gifts appears at one budget (₹ in India, $ elsewhere). On their phone, the giftee picks a 1st, 2nd and 3rd choice, and can mark one gift as coal: the one they'd hate. |
| **2. Everyone guesses** | Everyone else picks the one gift they'd give. Tinsel guesses too, first, and the TV shows the SHA-256 fingerprint of its guess straight away. |
| **3. The reveal** | The board turns into wrapped presents, with everyone's picks on the paper. Then they're unwrapped worst first: coal, misses, 3rd, 2nd and, slowest, the 1st choice. Guessing the 1st choice scores 3, the 2nd 2, the 3rd 1, and picking the coal costs a point. Each phone keeps its player's pick wrapped until the TV gets to it, and your browser checks Tinsel's fingerprint. |
| **4. The wish card** | Every giftee gets a private link: their confirmed wants, the gifts to avoid, what friends got wrong, and Tinsel's read on them. Share the link with your Secret Santa, save it as a picture for a story or a chat (no link in it), print it, or delete it from the device you played on. |

<p>
  <img src="docs/images/tv-reveal.webp" alt="The TV at the reveal: the board of gift photos with rank badges, coal and avatars, and the reveal list beside it with Tinsel's checked seal" width="70%">
  <img src="docs/images/phone-rank.webp" alt="A phone during a turn: the giftee ranks gift photos, with the Lock in button pinned to the bottom" width="25%">
</p>

**Solo ("Teach the elf")**: rank gifts on two boards while Tinsel and two helper elves try to read you. Tinsel starts with a blank notebook, guesses cold, learns from the reveal, and usually gets you on the second board. On the third you swap seats and try to beat Tinsel at guessing what Nani, a grandmother, would want.

![A solo reveal: your ranking on the board of photos, the reveal list, Tinsel's guess and seal check, and Tinsel's notes beside it](docs/images/solo-reveal.webp)

## Screens

| The TV lobby | A phone, picking | The wish card |
|---|---|---|
| ![The TV lobby: a QR code, the room code in big type, and the players who have joined](docs/images/tv-lobby.webp) | ![A phone picking the one gift to give, with the player's avatar on the chosen photo](docs/images/phone-pick.webp) | ![A wish card: three confirmed wants as photo cards with rank badges, the coal, and Tinsel's read](docs/images/wish-card.webp) |

| The reveal, unwrapping | A phone, in step with the TV | A wish card as a picture |
|---|---|---|
| ![The TV mid-reveal: most gifts still wrapped in red, ink and white paper with bows, players' avatars and Tinsel's chip on the paper, one gift coming out of its wrapping](docs/images/tv-unwrap.webp) | ![A phone during the reveal: the player's pick coming out of its wrapping, "Missed it", and a note that the giftee's 1st choice is still wrapped on the TV](docs/images/phone-wait.webp) | ![The wish card drawn as a phone-story picture: the 1st choice big, two more side by side, the coal and Tinsel's read, with no link in it](docs/images/wish-picture.webp) |

## How it uses Netlify

**Netlify Server is the referee.** One long-running Node process holds every room in memory and does the things a stateless function can't:

<!-- github-only -->
<p align="center"><img src="docs/images/readme/arch.gif" width="88%" alt="From the film, a diagram of the real server: a TV and three phones talk over WebSockets to Netlify Server, which holds three rooms with their seats, turn clocks and sealed picks; Tinsel's request goes out to Netlify AI Gateway and comes back as a sealed guess. Then Netlify restarts the server: the sockets close with code 1012, each room flies to Netlify Blobs as a snapshot, a new instance starts, the rooms come back with the same clocks and the phones reconnect to the same seats."></p>
<!-- /github-only -->

| Feature | What it does here |
|---|---|
| WebSockets (`upgradeWebSocket`) | One socket per TV and phone. The server pushes every phase change, timer and reveal. |
| In-memory state | Rooms, seats, sealed picks and Tinsel's notebook live in the process. Picks never leave the server before the reveal. |
| Server timers | 30-second picking clocks run on the server, so a slow phone can't stall the room. |
| `onShutdown` + `getWebSockets()` | Before an instance stops, every room's clock is frozen, the room is snapshotted to Netlify Blobs and sockets close with code 1012. |
| Rehydration | The next instance restores a room when its players reconnect, with the same seats, picks and remaining time. |
| `onHealthCheck` | Reports open rooms and sockets as named metrics. |
| Every room at once | Because one process sees every reveal in every room, it counts what giftees actually rank 1st, top three and coal. The tallies go to Blobs, and the front page shows the most wanted gifts (with a "Giftee favourite" badge) once there are enough boards. |
| Netlify Blobs | Room snapshots, wish cards, global stats and the gift tallies, with keys scoped to the deploy context so a Deploy Preview never touches production. |
| Netlify AI Gateway | Tinsel's guesses and wish-card lines from Gemini, with no API keys. A 4-second timeout, a circuit breaker and a kill switch fall back to the heuristic elf. |

The [How it's built page](https://elf.byharsh.cv/how) shows these numbers live, and every solo game has a **restart drill** that runs the real snapshot, 1012 and rehydrate path on your own room.

### Cheap to run

The server is built to stop when nobody plays, because that's when a forgotten tab would otherwise cost the most.

| Feature | What it saves |
|---|---|
| `config`: `scale: { max: 1 }`, `size: "small"`, `region: "cmh"` | One 1 GB instance at most, on any plan. It still scales to zero. |
| Sleeping rooms | A room with no moves for 20 minutes closes its sockets (code 4005) and a hidden tab lets go after 3 minutes, so Netlify can stop the instance. One tap on Resume brings the game back. |
| Netlify CDN for API reads | `/api/gifts` and `/api/stats` send `Netlify-CDN-Cache-Control` with `durable` and `stale-while-revalidate`, so people reading the front page or `/how` don't wake the server. |
| An `ignore` build command | `scripts/netlify-ignore.sh` skips production deploys (15 credits each) when a commit only changes CI, tests or ops. |
| AI limits | The cheapest Gemini model, a 4-second timeout, 60 calls a minute and 3,000 a day; past those, the heuristic elf plays for free. |

### Around the game

| Where | What |
|---|---|
| GitHub Actions | Typecheck, unit and end-to-end tests on every push; a browser job that plays the game in Chromium under the real Content Security Policy, runs axe and keeps the screenshots; bundle sizes in the run summary |
| GitHub security | CodeQL on every push and weekly, secret scanning with push protection, private vulnerability reporting ([SECURITY.md](SECURITY.md)), and a ruleset that keeps `main` from being force-pushed or deleted |
| Cloudflare | DNS for `byharsh.cv`. A status page Worker (Cron Trigger, Workers KV) is written and tested in [`ops/status`](ops/status/README.md) but isn't deployed, because its check of the game server would wake it and spend credits |

```mermaid
flowchart TB
  B["TV, phones and solo players"]
  CDN["Netlify CDN<br/>the React app"]
  S["Netlify Server<br/>rooms, timers, sealed picks, elf notebook"]
  BL[("Netlify Blobs<br/>snapshots, wish cards, stats")]
  GW["Netlify AI Gateway<br/>Gemini"]
  B -- "pages" --> CDN
  B -- "WebSocket" --> S
  S --> BL
  S -- "Tinsel's guesses" --> GW
```

## Design

The design system is Airbnb's, from the analysis on [getdesign.md](https://getdesign.md/airbnb/design-md), made ours: a white canvas, ink type, photo-first gift cards, one red per screen (Ribbon, #E31C3F) and one shadow. Tinsel gets its own green, the way Airbnb keeps purple for Luxe. Every one of the 100 gifts has a real, openly licensed photo, credited on the [How it's built page](https://elf.byharsh.cv/how#photos). Tokens are generated from [DESIGN.md](DESIGN.md) into CSS variables and W3C design tokens, and `npm run lint:design` checks it.

## Run it locally

You need Node 22 or newer.

```bash
npm install
npm run dev        # Vite on :5173 + the game server on :8788
```

Open <http://localhost:5173>. `npm run dev` runs `scripts/dev-server.ts`, a small stand-in for Netlify Server that runs the real entry file (`netlify/server/index.ts`) with the same request context, WebSocket upgrades and lifecycle hooks, so restarts can be tested on your machine: stop it with Ctrl-C mid-game, start it again, and the room comes back.

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the engine, deck, elves and filters (Vitest) |
| `npm run e2e` | Plays a solo game, a party game, a restart drill and a real restart over WebSockets |
| `npm run build` | Typecheck, build the app to `dist/` and the docs site to `dist/docs/` |
| `npm run tokens` | Regenerate `src/styles/tokens.css` and `design/tokens.json` from `DESIGN.md` |
| `npm run lint:design` | Check `DESIGN.md` (broken references, contrast, unused tokens) |
| `npm run preview` | Build, then serve `dist/` and the game server together on :8788 |

Tinsel uses the heuristic elf locally unless you give it a key: `KIE_GEMINI_KEY=… npm run dev`. On Netlify it uses AI Gateway automatically. More in [docs/DEPLOY.md](docs/DEPLOY.md).

## Project layout

```
data/deck.json           100 curated gifts and the solo boards
data/photos.json         Every gift photo's source, creator and licence
shared/                  The game itself: engine, elves, deck, filters, types (pure TypeScript)
netlify/server/          Netlify Server entry (Hono), rooms and sockets, AI, Blobs, stats
src/                     React app: screens, components, marks, sounds
public/gifts/            The gift photos (WebP, 480 and 960 px)
scripts/                 Local server stand-in, end-to-end checks, token and icon generators, browser tours
tests/                   Unit tests
ops/status/              An optional status page, a Cloudflare Worker (Cron Trigger, KV); not deployed
docs/                    Game design, architecture, decisions, edge cases, testing, deploy, privacy
docs-site/               Builds the docs site from the Markdown (dist/docs)
design/                  Design tokens in W3C (DTCG) format, generated from DESIGN.md
DESIGN.md                The design system, in the design.md format
```

## Docs

Every page below is also on the docs site at [elf.byharsh.cv/docs](https://elf.byharsh.cv/docs/), built from these same files.

- [Game design](docs/GAME-DESIGN.md): rules, scoring, the elves, solo, awards, wish cards
- [Design system](DESIGN.md): Airbnb's system made ours, photography, tokens, type, motion and icons
- [Architecture](docs/ARCHITECTURE.md): routing, the server, protocol, state machine, restarts, AI
- [Decisions](docs/DECISIONS.md): the choices that shaped the game and what they cost
- [Edge cases](docs/EDGE-CASES.md): every failure we thought of and what happens
- [Testing](docs/TESTING.md): what's automated, the chaos checks, the go/no-go list
- [Deploy](docs/DEPLOY.md): Netlify setup, the custom domain, environment variables
- [Privacy](docs/PRIVACY.md): what we keep, for how long, and what the AI sees
- [Security review](docs/SECURITY-REVIEW.md): how we attacked it, what we fixed and what keeps watch
- [Contributing](AGENTS.md): commands, rules and invariants, for people and coding agents
- [Submission](docs/SUBMISSION.md): the Netlify Unwrapped form and the film

## Credits

- The gift-matching idea comes from the party game tradition, in particular GiftTRAP (Nick Kellet, 2006). Know-It-Elf adds live play, an AI rival and the wish card.
- Design system: after Airbnb's, as analysed on [getdesign.md](https://getdesign.md). Nothing from Airbnb's brand ships.
- Photos: 100 gift photos and 5 scenes picked from [Openverse](https://openverse.org): CC0 photos from StockSnap and the WordPress photo directory, and Creative Commons photos from Flickr and Wikimedia Commons. Each photographer and licence is listed in [`data/photos.json`](data/photos.json) and on the [How it's built page](https://elf.byharsh.cv/how#photos).
- Icons: [Lucide](https://lucide.dev) (ISC). Fonts: Figtree and JetBrains Mono (SIL Open Font License), self-hosted with Fontsource. Confetti: [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC). Animation: [Motion](https://motion.dev) (MIT).
- Animated components (the seal check, the score counter, tap sparks, hold-to-delete and the shredder) are adapted from [React Bits](https://reactbits.dev) by David Haz, under its MIT + Commons Clause licence, which is kept in [`src/components/bits/LICENSE.md`](src/components/bits/LICENSE.md). They're used here as part of the game and aren't offered for reuse on their own.
- The logo, the marks and Tinsel's hat are original SVG, and every sound is synthesised in the browser.
- The film: the opening, the end card and the server diagrams are made from the game's own UI (its CSS, wrapping paper, gift photos and marks); the proof scene uses a [getdesign.md](https://getdesign.md) video template built on HyperFrames (Editorial Hop), bought and restyled with this design system; voices by [Sarvam](https://www.sarvam.ai) Bulbul; the music and sounds made in code; the footage recorded from the real game with scripted players.

## License

The code is [MIT](LICENSE) © 2026 Harsh Bhanushali. The photos keep their own licences, listed in [`data/photos.json`](data/photos.json).

<!-- github-only -->
<br>
<div align="center">

<a href="https://elf.byharsh.cv"><img src="docs/images/readme/outro.gif" width="100%" alt="The end card: a dark present unwraps into a pottery class for two, the giftee's first choice, and a red 1 and two friends who guessed it land on the photo; beside it the Know-It-Elf mark and name, Find out who really knows you, a Play solo now button and elf.byharsh.cv."></a>

<sub>Built by <a href="https://github.com/harshbhx">Harsh Bhanushali</a> for Netlify Unwrapped 2026, under the MIT licence.</sub>

</div>
<!-- /github-only -->
