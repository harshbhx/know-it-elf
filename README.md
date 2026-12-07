<!-- github-only -->
<p align="center">
  <a href="https://elf.byharsh.cv"><img src="docs/images/readme/intro.gif" alt="From the film: on a dark stage three presents unwrap one after another, into scented candles, fuzzy socks and a learn-to-juggle kit; beside each one a friend's speech bubble says Oh, thanks!, I love them! or You shouldn't have..., and the game's coal mark stamps the photo grey. The camera pulls back on all three, then a white page opens onto a board of eight presents that unwrap into gifts while the giftee's top three land." width="100%"></a>
</p>

<h1 align="center">Know-It-Elf</h1>

<p align="center">
  <b>Find out who really knows you.</b><br>
  A holiday party game for 2 to 8 friends and one AI elf, refereed by Netlify Server.
</p>

<p align="center">
  <a href="https://elf.byharsh.cv"><img alt="Play now at elf.byharsh.cv" src="https://img.shields.io/badge/Play_now-elf.byharsh.cv-E31C3F?style=for-the-badge"></a>
  <a href="https://elf.byharsh.cv/docs/"><img alt="Read the docs" src="https://img.shields.io/badge/Read_the-docs-222222?style=for-the-badge"></a>
  <a href="https://youtu.be/CnqWwSV_pKw"><img alt="Watch the film on YouTube, 1 min 55 s" src="https://img.shields.io/badge/Watch_the-film-222222?style=for-the-badge&logo=youtube&logoColor=white"></a>
</p>

<p align="center">
  <a href="https://github.com/harshbhx/know-it-elf/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/harshbhx/know-it-elf/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/harshbhx/know-it-elf/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/harshbhx/know-it-elf/actions/workflows/codeql.yml/badge.svg"></a>
  <a href="docs/ACCESSIBILITY.md"><img alt="Accessibility: axe finds no WCAG 2.1 AA issues" src="https://img.shields.io/badge/WCAG_2.1_AA-axe_clean-0B7A55"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-222222"></a>
  <br>
  <img alt="Netlify Server" src="https://img.shields.io/badge/Netlify_Server-WebSockets-00C7B7?logo=netlify&logoColor=white">
  <img alt="Netlify Blobs" src="https://img.shields.io/badge/Netlify-Blobs-00C7B7?logo=netlify&logoColor=white">
  <img alt="Netlify AI Gateway" src="https://img.shields.io/badge/Netlify-AI_Gateway-00C7B7?logo=netlify&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white">
  <img alt="TypeScript, strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
  <img alt="Hono 4" src="https://img.shields.io/badge/Hono-4-E36002?logo=hono&logoColor=white">
</p>

<p align="center">
  <a href="#how-a-round-works">How it plays</a> ·
  <a href="#how-it-uses-netlify">Netlify</a> ·
  <a href="#screens">Screens</a> ·
  <a href="#built-to-hold-up">Quality</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#docs">Docs</a>
</p>
<!-- /github-only -->

A holiday party game for 2 to 8 friends and one AI elf. One player secretly ranks the gifts they'd actually want from a board of eight. Everyone else guesses on their phones, and so does Tinsel, the elf, who locks in its guess before anything is revealed. The reveal shows who knows you best, and everyone leaves with a wish list the group has double-checked.

**No sign-up, nothing to install.** Play solo in about four minutes, or host a party on a TV with a phone each. Built for [Netlify Unwrapped 2026](https://www.netlify.com/unwrapped/) (Week 1, Gifting) on **Netlify Server**.

<!-- github-only -->
<div align="center">

<img src="docs/images/readme/film.gif" width="92%" alt="From the film, recorded from the real game: the room code BZJC flies from the TV into a phone that joins; the giftee ranks a top three on a phone while the picks land on a podium; the TV unwraps every pick while a card fills in the points, 3, 2 and 1, and Tinsel's sealed guess is checked against its fingerprint: same guess; a wish card scrolls on a phone beside the TV's finale.">

<sub><b><a href="https://youtu.be/CnqWwSV_pKw">Watch the film on YouTube</a>, 1 min 55 s.</b> Recorded from the real game with scripted players, with captions and three voices: a narrator, Tinsel and Netlify Server.</sub>

</div>
<!-- /github-only -->

## Highlights

- **An AI rival that can't cheat.** Tinsel guesses first. The TV shows the SHA-256 fingerprint of its guess straight away, and your browser checks it at the reveal.
- **Survives a server restart mid-turn.** A deploy or an instance swap snapshots every room to Netlify Blobs and brings it back with the same seats, sealed picks and clock. Every solo game has a button that does it to your own room.
- **Phones in step with the TV.** Each phone keeps its own pick wrapped until the TV unwraps it, so the whole room looks up at the same moment.
- **An elf that learns you.** Tinsel keeps a notebook on every player and reads you better each board, and you can watch it fill in.
- **Something useful at the end.** Every giftee gets a private wish card: confirmed wants, gifts to avoid and Tinsel's read on them.
- **Made for everyone at the party.** Keyboard play with letter keys, screen reader announcements, reduced motion, 44 px targets and an axe scan on every push.

## Why

Unwanted gifts are a yearly ritual, and the reason is well documented: givers choose for the moment of unwrapping, while people judge a gift by how useful it is once they own it ([Galak, Givi and Williams, 2016](https://doi.org/10.1177/0963721416656937)). The fix is to ask, but asking feels awkward. So Know-It-Elf turns asking into a game, and the game leaves behind a wish list your friends have checked.

## How a round works

| Step | What happens |
|---|---|
| **1. Rank in secret** | One player is the giftee. A board of eight brand-free gifts appears at one budget (₹ in India, $ elsewhere). On their phone, the giftee picks a 1st, 2nd and 3rd choice, and can mark one gift as coal: the one they'd hate. |
| **2. Everyone guesses** | Everyone else picks the one gift they'd give. Tinsel guesses too, first, and the TV shows the SHA-256 fingerprint of its guess straight away. A "Locked in" list shows who is still thinking. |
| **3. The reveal** | The board turns into wrapped presents, with everyone's picks on the paper. Then they're unwrapped worst first: coal, misses, 3rd, 2nd and, slowest, the 1st choice, each one announced in a spotlight. Guessing the 1st choice scores 3, the 2nd 2, the 3rd 1, and picking the coal costs a point. Each phone keeps its player's pick wrapped until the TV gets to it, and your browser checks Tinsel's fingerprint. |
| **4. The wish card** | Every giftee gets a private link: their confirmed wants, the gifts to avoid, what friends got wrong, and Tinsel's read on them. Share the link with your Secret Santa, save it as a picture for a story or a chat (no link in it), print it, or delete it from the device you played on. |

<p>
  <img src="docs/images/tv-reveal.webp" alt="The TV at the reveal: Asha's board of gift photos with rank badges, the coal and players' avatars, a spotlight card announcing her 1st choice with +3 for Dev, the reveal list, and Tinsel's checked seal with Beat the Elf for Dev" width="70%">
  <img src="docs/images/phone-rank.webp" alt="A phone during the giftee's turn: a countdown bar, three gifts ranked and one marked as coal, and the Lock in my ranking button pinned to the bottom" width="25%">
</p>

**Solo ("Teach the elf")**: rank gifts on two boards while Tinsel and two helper elves try to read you. Tinsel starts with a blank notebook, guesses cold, learns from the reveal, and usually gets you on the second board. On the third you swap seats and try to beat Tinsel at guessing what Nani, a grandmother, would want. There are no clocks in solo.

## Screens

Every picture is a real capture of the game. Open a group to see it.

<details>
<summary><b>The TV</b>: lobby, picking, unwrapping, scores and the finale</summary>

| The lobby | Phones picking |
|---|---|
| ![The TV lobby: a QR code and the room code as four big letter keys, three players' cards and an open seat, Tinsel as the rival, and Start the game](docs/images/tv-lobby.webp) | ![The TV while phones pick: the board of eight gift photos, a countdown ring at 27 seconds, and a Locked in list showing who has locked in and who is still thinking](docs/images/tv-picking.webp) |

| Unwrapping, worst first | After the turn |
|---|---|
| ![The TV mid-reveal: most gifts still in red, ink and white wrapping paper with players' avatars on them, and a spotlight card announcing the 3rd choice](docs/images/tv-unwrap.webp) | ![The scores after a turn: Humans vs Tinsel as a bar, and a leaderboard with bars and this turn's points beside each player](docs/images/tv-scores.webp) |

| The finale | |
|---|---|
| ![The finale: a podium for the top three, Humans 6 to Tinsel 0, and award cards for Head Elf, Mind Reader and Elf Slayer](docs/images/tv-finale.webp) | |

</details>

<details>
<summary><b>The phones</b>: ranking, picking and the result</summary>

| The giftee ranks | A friend picks | In step with the TV |
|---|---|---|
| ![A phone during the giftee's turn: a countdown bar, three gifts ranked and one marked as coal, and the Lock in my ranking button](docs/images/phone-rank.webp) | ![A phone picking the one gift to give, with the player's avatar on the chosen photo and a countdown bar](docs/images/phone-pick.webp) | ![A phone during the reveal: the player's pick was the giftee's 2nd choice, +2 points, and the 1st choice is still wrapped on the TV](docs/images/phone-wait.webp) |

</details>

<details>
<summary><b>Solo</b>: ranking, the reveal and Nani's board</summary>

| Board 1: rank in secret | Board 3: guess for Nani |
|---|---|
| ![Solo, board 1: three gifts ranked and one marked as coal, Tinsel's sealed guess, its notes on you and the scores](docs/images/solo-rank.webp) | ![Solo, board 3: guess what Nani, a grandmother, would want and beat Tinsel to it](docs/images/solo-nani.webp) |

![A solo reveal on board 2: your ranking on the board, a spotlight on your 1st choice, the reveal list, and Tinsel's notes, which have learned what you like](docs/images/solo-reveal.webp)

</details>

<details>
<summary><b>The wish card</b>: the page and the picture</summary>

| The wish card | A wish card as a picture |
|---|---|
| ![A wish card: three confirmed wants as photo cards with rank badges, the coal, and Tinsel's read](docs/images/wish-card.webp) | ![The wish card drawn as a phone-story picture: the 1st choice big, two more side by side, the coal and Tinsel's read, with no link in it](docs/images/wish-picture.webp) |

</details>

<details>
<summary><b>The website</b>: the front page and How it's built</summary>

| The front page | How it's built |
|---|---|
| ![The front page: "Find out who really knows you", two buttons, and a board of gift photos where a round plays out with rank badges, avatars and Tinsel's sealed guess](docs/images/landing.webp) | ![The How it's built page, with live numbers from the game server](docs/images/how.webp) |

</details>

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
| `onShutdown` + `getWebSockets()` | Before an instance stops, every room is taken out of play, its clock frozen and its snapshot written to Netlify Blobs; then sockets close with code 1012. |
| Rehydration | The next instance restores a room when its players reconnect, with the same seats, picks and remaining time. |
| `onHealthCheck` | Reports open rooms and sockets as named metrics. |
| Every room at once | Because one process sees every reveal in every room, it counts what giftees actually rank 1st, top three and coal. The tallies go to Blobs, and the front page shows the most wanted gifts (with a "Giftee favourite" badge) once there are enough boards. |
| Netlify Blobs | Room snapshots, wish cards, global stats and the gift tallies, with keys scoped to the deploy context so a Deploy Preview never touches production. |
| Netlify AI Gateway | Tinsel's guesses and wish-card lines from Gemini, with no API keys. A 4-second timeout, a circuit breaker and a kill switch fall back to the heuristic elf. |

The [How it's built page](https://elf.byharsh.cv/how) shows these numbers live, and every solo game has a **restart drill** that runs the real snapshot, 1012 and rehydrate path on your own room.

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

<details>
<summary><b>Cheap to run</b>: how the server gets to sleep when nobody plays</summary>

The server is built to stop when nobody plays, because that's when a forgotten tab would otherwise cost the most.

| Feature | What it saves |
|---|---|
| `config`: `scale: { max: 1 }`, `size: "small"`, `region: "cmh"` | One 1 GB instance at most, on any plan. It still scales to zero. |
| Sleeping rooms | A room with no moves for 20 minutes closes its sockets (code 4005) and a hidden tab lets go after 3 minutes, so Netlify can stop the instance. One tap on Resume brings the game back. |
| Netlify CDN for API reads | `/api/gifts` and `/api/stats` send `Netlify-CDN-Cache-Control` with `durable` and `stale-while-revalidate`, so people reading the front page or `/how` don't wake the server. |
| An `ignore` build command | `scripts/netlify-ignore.sh` skips production deploys (15 credits each) when a commit only changes CI, tests or ops. |
| AI limits | The cheapest Gemini model, a 4-second timeout, 60 calls a minute and 3,000 a day; past those, the heuristic elf plays for free. |

</details>

<details>
<summary><b>Around the game</b>: GitHub Actions, GitHub security and Cloudflare</summary>

| Where | What |
|---|---|
| GitHub Actions | Typecheck, unit and end-to-end tests on every push; a browser job that plays the game in Chromium under the real Content Security Policy, runs axe and keeps the screenshots; bundle sizes in the run summary |
| GitHub security | CodeQL on every push and weekly, secret scanning with push protection, private vulnerability reporting ([SECURITY.md](SECURITY.md)), and a ruleset that keeps `main` from being force-pushed or deleted |
| Cloudflare | DNS for `byharsh.cv`. A status page Worker (Cron Trigger, Workers KV) is written and tested in [`ops/status`](ops/status/README.md) but isn't deployed, because its check of the game server would wake it and spend credits |

</details>

## Built to hold up

A party game gets one chance: if it breaks mid-round, the room moves on. So it's tested like a product.

| Area | What's in place | More |
|---|---|---|
| Tests | Typecheck; unit tests for the engine, server, elves, deck and AI limits; end-to-end games over real WebSockets, including a real restart; two browser tours that play a whole solo game and a six-turn party | [Testing](docs/TESTING.md) |
| Edge cases | Every failure we thought of, from a phone in a pocket to a deploy mid-turn, with what happens and what checks it | [Edge cases](docs/EDGE-CASES.md) |
| Security | Attacked on purpose before launch (sockets, rooms, codes, names, the API, the page), then fixed: per-network limits, a self-only Content Security Policy, CodeQL on every push | [Security review](docs/SECURITY-REVIEW.md) |
| Accessibility | WCAG 2.1 AA checked by axe on every push, keyboard play, screen reader announcements, reduced motion and 44 px targets | [Accessibility](docs/ACCESSIBILITY.md) |
| A last audit | Before judging, the server, the engine and the client were audited again: 25 bugs fixed, each with a regression test or a documented edge case | [Decision 21](docs/DECISIONS.md#21-a-game-stage-and-one-more-audit-before-judging) |

## Design

The design system is Airbnb's, from the analysis on [getdesign.md](https://getdesign.md/airbnb/design-md), made ours: a white canvas, ink type, photo-first gift cards, one red per screen (Ribbon, #E31C3F) and one shadow. Tinsel gets its own green, the way Airbnb keeps purple for Luxe. In play, the screens sit on a soft grey stage of white cards that read from across a room: a turn tracker, a countdown ring, a "Locked in" list, a spotlight that announces each gift, a leaderboard and a podium. Every one of the 100 gifts has a real, openly licensed photo, credited on the [How it's built page](https://elf.byharsh.cv/how#photos). Tokens are generated from [DESIGN.md](DESIGN.md) into CSS variables and W3C design tokens, and `npm run lint:design` checks it.

## Run it locally

You need Node 22 or newer.

```bash
npm install
npm run dev        # Vite on :5173 + the game server on :8788
```

Open <http://localhost:5173>. `npm run dev` runs `scripts/dev-server.ts`, a small stand-in for Netlify Server that runs the real entry file (`netlify/server/index.ts`) with the same request context, WebSocket upgrades and lifecycle hooks, so restarts can be tested on your machine: stop it with Ctrl-C mid-game, start it again, and the room comes back.

Tinsel uses the heuristic elf locally unless you give it a key: `KIE_GEMINI_KEY=… npm run dev`. On Netlify it uses AI Gateway automatically. More in [docs/DEPLOY.md](docs/DEPLOY.md).

<details>
<summary><b>All commands</b></summary>

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the engine, server, deck, elves and filters (Vitest) |
| `npm run e2e` | Plays a solo game, a party game, a restart drill and a real restart over WebSockets |
| `npm run build` | Typecheck, build the app to `dist/` and the docs site to `dist/docs/` |
| `npm run tokens` | Regenerate `src/styles/tokens.css` and `design/tokens.json` from `DESIGN.md` |
| `npm run lint:design` | Check `DESIGN.md` (broken references, contrast, unused tokens) |
| `npm run preview` | Build, then serve `dist/` and the game server together on :8788 |

</details>

<details>
<summary><b>Project layout</b></summary>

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
docs/                    Game design, architecture, decisions, edge cases, testing, deploy, privacy, accessibility
docs-site/               Builds the docs site from the Markdown (dist/docs)
design/                  Design tokens in W3C (DTCG) format, generated from DESIGN.md
DESIGN.md                The design system, in the design.md format
```

</details>

## Docs

Every page below is also on the docs site at [elf.byharsh.cv/docs](https://elf.byharsh.cv/docs/), built from these same files.

| The game | Engineering | Running it |
|---|---|---|
| [Game design](docs/GAME-DESIGN.md): rules, scoring, the elves, solo, awards, wish cards | [Architecture](docs/ARCHITECTURE.md): routing, the server, protocol, state machine, restarts, AI | [Deploy](docs/DEPLOY.md): Netlify setup, the custom domain, environment variables |
| [Design system](DESIGN.md): Airbnb's system made ours, photography, tokens, type, motion and icons | [Decisions](docs/DECISIONS.md): the choices that shaped the game and what they cost | [Accessibility](docs/ACCESSIBILITY.md): who can play, what's checked, the known gaps |
| [Submission](docs/SUBMISSION.md): the Netlify Unwrapped form and the film | [Edge cases](docs/EDGE-CASES.md): every failure we thought of and what happens | [Privacy](docs/PRIVACY.md): what we keep, for how long, and what the AI sees |
| | [Testing](docs/TESTING.md): what's automated, the chaos checks, the go/no-go list | [Contributing](AGENTS.md): commands, rules and invariants, for people and coding agents |
| | [Security review](docs/SECURITY-REVIEW.md): how we attacked it, what we fixed and what keeps watch | |

## Credits

<details>
<summary><b>Photos, design, icons, fonts, components and the film</b></summary>

- The gift-matching idea comes from the party game tradition, in particular GiftTRAP (Nick Kellet, 2006). Know-It-Elf adds live play, an AI rival and the wish card.
- Design system: after Airbnb's, as analysed on [getdesign.md](https://getdesign.md). Nothing from Airbnb's brand ships.
- Photos: 100 gift photos and 5 scenes picked from [Openverse](https://openverse.org): CC0 photos from StockSnap and the WordPress photo directory, and Creative Commons photos from Flickr and Wikimedia Commons. Each photographer and licence is listed in [`data/photos.json`](data/photos.json) and on the [How it's built page](https://elf.byharsh.cv/how#photos).
- Icons: [Lucide](https://lucide.dev) (ISC). Fonts: Figtree and JetBrains Mono (SIL Open Font License), self-hosted with Fontsource. Confetti: [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC). Animation: [Motion](https://motion.dev) (MIT).
- Animated components (the seal check, the score counter, tap sparks, hold-to-delete and the shredder) are adapted from [React Bits](https://reactbits.dev) by David Haz, under its MIT + Commons Clause licence, which is kept in [`src/components/bits/LICENSE.md`](src/components/bits/LICENSE.md). They're used here as part of the game and aren't offered for reuse on their own.
- The logo, the marks and Tinsel's hat are original SVG, and every sound is synthesised in the browser.
- The film: the opening, the end card and the server diagrams are made from the game's own UI (its CSS, wrapping paper, gift photos and marks); the proof scene uses a [getdesign.md](https://getdesign.md) video template built on HyperFrames (Editorial Hop), bought and restyled with this design system; voices by [Sarvam](https://www.sarvam.ai) Bulbul; the music and sounds made in code; the footage recorded from the real game with scripted players.

</details>

## License

The code is [MIT](LICENSE) © 2026 Harsh Bhanushali. The photos keep their own licences, listed in [`data/photos.json`](data/photos.json).

<!-- github-only -->
<br>
<div align="center">

<a href="https://elf.byharsh.cv"><img src="docs/images/readme/outro.gif" width="100%" alt="The end card: a dark present unwraps into a pottery class for two, the giftee's first choice, and a red 1 and two friends who guessed it land on the photo; beside it the Know-It-Elf mark and name, Find out who really knows you, a Play solo now button and elf.byharsh.cv."></a>

<sub>Built by <a href="https://github.com/harshbhx">Harsh Bhanushali</a> for Netlify Unwrapped 2026, under the MIT licence.</sub>

</div>
<!-- /github-only -->
