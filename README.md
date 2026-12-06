# Know-It-Elf

> **Circle what you want. See who knew.**

A holiday party game where your friends and an AI elf race to guess the gift you'd actually want. One player circles their top three on a catalog page of eight gifts, in secret; everyone else sticks a dot on their guess, and Tinsel the elf seals its own. The reveal settles it, and everyone leaves with a wish list the group has double-checked.

**Play it at [elf.byharsh.cv](https://elf.byharsh.cv).** Solo takes about 4 minutes, or host a party on a TV and play from your phones. No sign-up.

**Read the docs at [elf.byharsh.cv/docs](https://elf.byharsh.cv/docs/)**: the same pages as the `docs/` folder, as a site.

Built for [Netlify Unwrapped 2026](https://www.netlify.com/unwrapped/) (Week 1, Gifting) on **Netlify Server**.

![The landing page: "Circle what you want. See who knew." beside a catalog page where a round plays out in marker, stickers and a gold seal](docs/images/landing.webp)

## Why

Unwanted gifts are a yearly ritual, and the reason is well documented: givers optimise for the moment of unwrapping, while recipients care about how useful a gift is once they own it ([Galak, Givi & Williams, 2016](https://doi.org/10.1177/0963721416656937)). The fix is simple, just ask, but asking feels awkward. So Know-It-Elf turns asking into a game, and the game's by-product is a wish list your friends have checked.

## How a round works

| | |
|---|---|
| **1. Eight gifts** | One player is the giftee. A board of 8 brand-free gifts appears in your budget (₹ in India, $ elsewhere): two practical gifts, an experience, a treat, something cosy, a voucher, a wildcard and a classic. |
| **2. Secret picks** | The giftee circles a top three and can cross out one gift as coal. Everyone else sticks a dot on the one gift they'd give. Tinsel seals its guess first, and its SHA-256 hash goes on screen. |
| **3. The reveal** | Coal, misses, then 3rd, 2nd and 1st. +3 for their favourite, +2, +1, −1 for coal, and +1 for any human who beats the elf. The browser checks Tinsel's seal. |
| **4. Wish cards** | Everyone gets a private link: confirmed wants, hard nopes, what friends got wrong, and the elf's read on them. |

<p>
  <img src="docs/images/tv-picking.webp" alt="The TV during secret picks: a catalog page of eight gifts, who has sealed, and a timer" width="66%">
  <img src="docs/images/phone-rank.webp" alt="A phone circling its top three in red marker, with one gift crossed out as coal" width="24%">
</p>

**Solo ("Teach the elf")**: circle gifts on two boards while Tinsel, Sprig and Holly try to read you. Tinsel starts with a blank notebook, guesses cold, learns from the reveal, then usually gets you on board 2. On board 3 you swap seats and try to beat Tinsel at guessing what Nani wants.

![A solo reveal: the giftee's marks and everyone's stickers on the page, the reveal list, Tinsel's checked seal and its notebook](docs/images/solo-reveal.webp)

## How it uses Netlify

**Netlify Server is the referee.** One long-running Node process holds every room in memory and does the things a stateless function can't:

| Feature | What it does here |
|---|---|
| WebSockets (`upgradeWebSocket`) | One socket per TV and phone. The server pushes every phase change, timer and reveal. |
| In-memory state | Rooms, seats, sealed picks and Tinsel's notebook live in the process. Picks never leave the server before the reveal. |
| Server timers | 30-second picking clocks run on the server, so a slow phone can't stall the room. |
| `onShutdown` + `getWebSockets()` | Before an instance stops, every room's clock is frozen, the room is snapshotted to Netlify Blobs and sockets close with code 1012. |
| Rehydration | The next instance restores a room when its players reconnect, with the same seats, picks and remaining time. |
| `onHealthCheck` | Reports open rooms and sockets as named metrics. |
| Netlify Blobs | Room snapshots, wish cards and global stats, with keys scoped to the deploy context so a Deploy Preview never touches production. |
| Netlify AI Gateway | Tinsel's guesses and wish-card lines from Gemini, with no API keys. A 4-second timeout, a circuit breaker and a kill switch fall back to the heuristic elf. |

The [under-the-hood page](https://elf.byharsh.cv/how) shows these numbers live, and every solo game has a **restart drill** that runs the real snapshot → 1012 → rehydrate path on your own room.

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
shared/                  The game itself: engine, elves, deck, filters, types (pure TypeScript)
netlify/server/          Netlify Server entry (Hono), rooms and sockets, AI, Blobs, stats
src/                     React app: screens, components, original SVG art, sounds
scripts/                 Local server stand-in, end-to-end checks, icon generator, browser tour
tests/                   Unit tests
docs/                    Game design, architecture, decisions, edge cases, testing, deploy, privacy
docs-site/               Builds the docs site from the Markdown (dist/docs)
design/                  Design tokens in W3C (DTCG) format, generated from DESIGN.md
DESIGN.md                The design system, in the design.md format
```

## Docs

Every page below is also on the docs site at [elf.byharsh.cv/docs](https://elf.byharsh.cv/docs/), built from these same files.

- [Game design](docs/GAME-DESIGN.md): rules, scoring, the elves, solo, awards, wish cards
- [Design system](DESIGN.md): the Wish Book, the marks, tokens, type, motion and icons
- [Architecture](docs/ARCHITECTURE.md): routing, the server, protocol, state machine, restarts, AI
- [Decisions](docs/DECISIONS.md): the choices that shaped the game and what they cost
- [Edge cases](docs/EDGE-CASES.md): every failure we thought of and what happens
- [Testing](docs/TESTING.md): what's automated, the chaos checks, the go/no-go list
- [Deploy](docs/DEPLOY.md): Netlify setup, the custom domain, environment variables
- [Privacy](docs/PRIVACY.md): what we keep, for how long, and what the AI sees
- [Contributing](AGENTS.md): commands, rules and invariants, for people and coding agents
- [Submission](docs/SUBMISSION.md): the Netlify Unwrapped form and the 90-second video script

## Credits

- The gift-matching idea comes from the party game tradition, in particular GiftTRAP (Nick Kellet, 2006). Know-It-Elf adds live play, an AI rival and the wish card.
- Icons: [Lucide](https://lucide.dev) (ISC). Fonts: Fraunces, Archivo, Caveat and JetBrains Mono (SIL Open Font License), self-hosted with Fontsource. Confetti: [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC). Animation: [Motion](https://motion.dev) (MIT).
- Animated components (the seal check, the score counter, tap sparks, hold-to-delete and the shredder) are adapted from [React Bits](https://reactbits.dev) by David Haz, under its MIT + Commons Clause licence, which is kept in [`src/components/bits/LICENSE.md`](src/components/bits/LICENSE.md). They're used here as part of the game and aren't offered for reuse on their own.
- The design system takes its look from holiday mail-order catalogs, and its rules from the Apple and PostHog systems documented on [getdesign.md](https://getdesign.md) and Meta's open-source [Astryx](https://github.com/facebook/astryx) foundations; see [DESIGN.md](DESIGN.md#where-it-comes-from).
- The marks, the seal and the wordmark are original SVG, and every sound is synthesised in the browser.

## License

[MIT](LICENSE) © 2026 Harsh Bhanushali
