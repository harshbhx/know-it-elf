# Architecture

Know-It-Elf is a static React app plus one long-running game server on **Netlify Server**. The server keeps every room in memory, runs the clocks, talks to every screen over WebSockets, and saves rooms to **Netlify Blobs** so restarts don't end games. Tinsel's guesses come from Gemini through **Netlify AI Gateway**, with a heuristic fallback.

```mermaid
flowchart TB
  B["Browsers<br/>TV, phones, solo"]
  CDN["Netlify CDN<br/>the React app in dist/"]
  subgraph NS["Netlify Server"]
    API["Hono routes<br/>/api/*"]
    HUB["hub.ts<br/>rooms, sockets, timers"]
    ENG["shared/engine.ts<br/>the rules, pure"]
  end
  BL[("Netlify Blobs<br/>store: know-it-elf")]
  GW["Netlify AI Gateway<br/>Gemini"]
  B -- "pages and assets" --> CDN
  B -- "WebSocket /ws, JSON v1" --> HUB
  B -- "POST /api/rooms, wish cards" --> API
  HUB --> ENG
  HUB -- "snapshots, wish cards, stats" --> BL
  API -- "read and delete wish cards" --> BL
  HUB -- "Tinsel's guesses" --> GW
```

## Contents

- [Request routing on Netlify](#request-routing-on-netlify)
- [Code layout](#code-layout)
- [The server](#the-server)
- [Rooms and the state machine](#rooms-and-the-state-machine)
- [WebSocket protocol (v1)](#websocket-protocol-v1)
- [Reconnecting](#reconnecting)
- [Restarts](#restarts)
- [Storage](#storage)
- [Tinsel and the AI](#tinsel-and-the-ai)
- [Security and limits](#security-and-limits)
- [What it costs to run](#what-it-costs-to-run)
- [The front end](#the-front-end)

## Request routing on Netlify

Netlify answers a request in this order: edge functions → redirects and rewrites → static files → functions → **the server**. Know-It-Elf uses it like this:

| Path | Served by |
|---|---|
| `/`, `/assets/*`, `/og.png`, `/favicon.svg`… | Static files from `dist/` |
| `/solo`, `/how`, `/join`, `/join/*`, `/host`, `/host/*`, `/card/*` | Rewrites to `/index.html` (status 200) in `netlify.toml` |
| `/api/*`, `/ws` | Netlify Server, claimed by `config.path` in `netlify/server/index.ts` |
| Anything else | `dist/404.html` (a copy of the app that shows "Lost in the workshop") with status 404 |

> [!WARNING]
> **Never add a catch-all `/* /index.html 200`.** Rewrites run before the server, so it would swallow `/api/*` and `/ws` and the game would stop working. Client routes are listed one by one.

## Code layout

| Path | Role | Runs in |
|---|---|---|
| `shared/types.ts` | Room state, wire protocol, views | Server and browser |
| `shared/engine.ts` | Rules: seats, turns, scoring, reveal steps, awards, wish cards, snapshots, per-viewer views. **Pure**: no I/O, no timers, time comes in as `now`. | Server (and tests) |
| `shared/elves.ts` | Tinsel's heuristic and notebook, Sprig, Holly, the handicap, archetypes | Server |
| `shared/deck.ts` | Deck loading, budget bands, board builder, solo boards | Both |
| `shared/names.ts` | Generated names, the name and line filter | Both |
| `shared/rng.ts` | Seeded random numbers (so boards are reproducible) | Both |
| `netlify/server/index.ts` | Entry: Hono routes, WebSocket upgrade, lifecycle hooks, `config` | Netlify Server |
| `netlify/server/hub.ts` | Rooms in memory, sockets, timers, elf decisions, snapshots, drill, shutdown | Netlify Server |
| `netlify/server/ai.ts` | Gemini calls with timeout, breaker, rate cap and kill switch | Netlify Server |
| `netlify/server/store.ts` | Blobs wrapper with memory and file fallbacks, key layout | Netlify Server |
| `netlify/server/stats.ts` | Global counters for `/how` | Netlify Server |
| `netlify/server/runtime.ts` | Tokens, hashes, room codes, deploy context, `waitUntil` | Netlify Server |
| `src/` | React 19 app: screens, components, art, sounds, socket hook | Browser |
| `scripts/dev-server.ts` | Local stand-in for Netlify Server | Your machine |

## The server

`netlify/server/index.ts` exports a Hono app (Netlify calls its `fetch(request, context)`) and a `config`:

```ts
export const config: Config = {
  path: ["/api/*", "/ws"],
  scale: { max: 1 },
  size: "small",
  region: "cmh",
};
```

- **One instance, on any plan.** Every room lives in this process's memory, so a second instance would split a party in two. Free and Personal plans allow one anyway; `max: 1` keeps it true on bigger plans and caps what the server can cost. It still scales to zero when nobody plays.
- **Small, in US East.** The game spends most of its time waiting for people, so 1 GB is plenty. `cmh` (Columbus) is closest to the judges; players in India see about 200 ms, which a turn-based game doesn't notice.

### HTTP routes

| Method | Path | Does | Responses |
|---|---|---|---|
| GET | `/api/health` | Liveness and instance id | 200 `{ ok, instance, uptimeMs, shuttingDown }` |
| GET | `/api/boot` | Currency and budget band from the visitor's country, AI mode, deck version | 200 |
| POST | `/api/rooms` | Opens a party room | 201 `{ code, hostToken }`; 429 over 10 a minute or 40 an hour per IP; 503 while restarting, or full with no idle room to put away |
| GET | `/ws` | WebSocket upgrade (`idleTimeout: 20`) | 101; 426 without an upgrade header; 429 when one IP already holds 24 sockets; 503 while restarting or at 150 sockets |
| GET | `/api/stats` | Live numbers for `/how`: instance, uptime, rooms, sockets, last snapshot, store, AI mode and call counts (never the AI's error text), global counters | 200, cached 3 s on the CDN |
| GET | `/api/gifts` | What giftees want: per-gift tallies from every revealed board (most wanted, most often coal) | 200, cached 30 s in browsers and 60 s on the CDN |
| GET | `/api/card/:token` | A wish card (without its owner hash) | 200; 404 (bad token format never touches storage) |
| DELETE | `/api/card/:token` | Deletes a wish card, with the owner's key in `X-Card-Key` | 204 (also for an unknown card); 403 without the right key |
| * | `/api/*` | Anything else | 404 JSON |

Everything else sends `Cache-Control: no-store`; wish cards also send `X-Robots-Tag: noindex`. The two read-only routes send `Netlify-CDN-Cache-Control: public, durable, max-age=…, stale-while-revalidate=…`: one copy shared by every edge, refreshed in the background. They also send `Netlify-Vary: query=v`, keying the cache on a parameter the app never sends, so a random query string can't skip the copy and reach the server. Someone who only reads the front page or `/how` is answered by the CDN and doesn't wake the server (see [What it costs to run](#what-it-costs-to-run)). Each deploy clears those copies.

### Lifecycle hooks

| Hook | What we do |
|---|---|
| `onStart` | Log the instance id. Nothing slow: the first request's 20-second header limit includes the cold start. |
| `onShutdown(({ drained }))` | `hub.shutdown()`: pause every room's clock, snapshot every room to Blobs, flush stats, close sockets with **1012**. Then wait for `drained` and flush stats again. |
| `onHealthCheck(…, { interval: 5_000 })` | Report `rooms` and `sockets` as named metrics. |

`getContext()` gives the visitor's country (for the currency) and IP (for rate limits) and the deploy context (for Blob keys).

## Rooms and the state machine

A room is one `RoomState` object (`shared/types.ts`). Everything that must survive a restart lives in it: seats, the turn order, every turn's board, picks and ranking, Tinsel's sealed pick, scores, the notebooks, the timer and the wish-card tokens. Seat and host tokens are stored only as SHA-256 hashes.

```mermaid
stateDiagram-v2
  [*] --> lobby: room created
  lobby --> board: start
  board --> picking: Tinsel seals its guess
  picking --> reveal: all locked in, or time up
  picking --> scores: silent giftee, after the grace
  reveal --> scores: party
  reveal --> board: solo, Next
  reveal --> finale: solo, after board 3
  scores --> board: next turn
  scores --> finale: no turns left
  finale --> [*]
```

### Clocks

The server owns every clock. A timer is stored as `endsAt` (epoch ms) while running and as `remainingMs` while paused, with a `kind` that says what happens when it fires (`picking`, `grace`, `reveal`, `scores`). `hub.schedule()` keeps one `setTimeout` per room in step with it.

| Clock | Length |
|---|---|
| Picking (party) | 30 s |
| Grace for a silent giftee (once per turn) | 15 s |
| Reveal (party) | 1.6 s per step + 2.8 s |
| Scores (party) | 6 s |
| Skipped turn | 3 s |

Solo has no picking, reveal or scores clocks: the player moves on with Next.

**Clocks pause** when the last socket leaves a room and in every snapshot. They resume when someone comes back, and never with less than 5 seconds, so a reconnecting phone always has time to act.

### Views: who sees what

Every broadcast goes through `engine.viewFor(state, viewer, now)`, which builds a separate `ViewState` per connection:

- During picking nobody sees anyone's pick or the giftee's ranking. A viewer only sees their own (`turn.mine`) and who has locked in.
- Tinsel's pick and salt are only sent in `turn.reveal`, after the reveal starts. Before that, only the hash (`turn.elfSeal`) is sent.
- Tinsel's notebook is sent to the TV and the solo player only.
- `you.cardToken` (the wish-card link) goes only to that seat's own connection.
- Hashes of seat and host tokens never leave the server.

`tests/engine.test.ts` checks this ("hides picks and rankings until the reveal").

## WebSocket protocol (v1)

JSON text frames over `wss://<host>/ws`. Every message has a `t` field. Messages are at most 4 KB.

### Client → server

| `t` | Fields | Who may send it | Effect |
|---|---|---|---|
| `hello` | `role` (`tv` \| `player` \| `solo`), `room?`, `seatToken?`, `hostToken?`, `name?`, `line?` | Anyone, once per socket, within 10 s | Joins or rejoins a room (see below) |
| `start` | | Host (TV) | Starts the game |
| `line` | `text` | Any seat, lobby only | Changes your "This month I'm…" line |
| `rank` | `first`, `second`, `third`, `coal?` | This turn's giftee | Seals the ranking |
| `pick` | `cardId` | A human giver | Seals the pick |
| `next` | | Host, or the solo player | Moves on from reveal or scores |
| `kick` | `seatId` | Host | Removes a player |
| `drill` | | Host, or the solo player | Runs the restart drill on this room |
| `ping` | `at` | Anyone | Server answers `pong` |

**`hello` decides who you are:**

1. `role: "solo"` with no `room`: creates a solo room (6-letter code), adds your seat and starts board 1.
2. `role: "tv"` with `room` and the right `hostToken`: you are the host screen.
3. `room` and a `seatToken` that matches a seat: you get that seat back (rejoin, refresh, another tab).
4. `role: "player"` with `room` and no matching token: a new seat in a party room.

If the room isn't in memory, the server tries to restore it from its snapshot first (see [Restarts](#restarts)).

### Server → client

| `t` | Fields | When |
|---|---|---|
| `welcome` | `room`, `state`, `seatId?`, `seatToken?`, `hostToken?` | After a successful `hello`. `seatToken` is only sent when a new seat is created. |
| `state` | `state` | After every change in the room, to every connection (each gets its own view) |
| `pong` | `at`, `serverNow` | Reply to `ping` |
| `error` | `code`, `message` | A rejected message. The message is written for players. |
| `bye` | `reason` | Before the host removes you |

### Error codes

| Code | Meaning | Fatal on connect |
|---|---|---|
| `no-room` | Bad or unknown code, a finished solo game, or a solo code used to join | yes |
| `not-host` | Host-only action, or a wrong host token | yes |
| `room-full` | 8 humans already | yes |
| `game-over` | Joining a finished game | yes |
| `busy` | 80 rooms open on this instance, none idle long enough to put away | yes |
| `already-joined` | A second `hello` on one socket | yes |
| `already-started`, `no-players` | `start` at the wrong time | |
| `bad-phase` | Action in the wrong phase | |
| `not-giftee`, `is-giftee` | Ranking when you're a giver, or picking when you're the giftee | |
| `bad-ranking`, `bad-coal`, `bad-pick` | Cards not on the board, duplicates, coal inside the top three | |
| `locked` | Already sealed | |
| `no-seat` | Action before joining, or an unknown seat | |
| `bad-message` | Not JSON, no `t`, unknown `t`, or over 4 KB | |
| `slow-down` | More than 40 messages in 10 s, a second restart drill within 15 s, or (on `hello`) more than 12 new solo games from one network in 10 minutes | yes, on `hello` |
| `server-error` | A bug; logged on the server | |

"Fatal on connect" errors stop the client from retrying when they arrive before the first `welcome`.

### Close codes

| Code | Sent when | The client… |
|---|---|---|
| 1012 | The server is restarting (shutdown or drill) | reconnects after 150 ms and shows "restarting" |
| 4000 | No `hello` within 10 s | retries normally |
| 4001 | The same seat or host screen opened somewhere else | stops and says the game is open elsewhere |
| 4003 | The host removed this player | stops |
| 4005 | The room has had no moves for 20 minutes, with screens still connected | stops and shows "Paused while nobody was playing" with a **Resume** button |
| 4008 | Five failed `hello`s on one socket (guessing codes or host tokens) | retries normally; a real client stops at its first failed `hello` |

## Reconnecting

The client hook (`src/lib/socket.ts`) treats the socket as disposable:

- **Session**: `welcome` gives a seat token, saved in `localStorage` (`kie:solo`, `kie:player:<CODE>`, `kie:host:<CODE>`) for 3 hours. Every reconnect sends it in `hello`, so a refresh or a new socket gets the same seat.
- **Backoff**: 250 ms, doubling up to 4 s, for 12 attempts (about 35 s), then an offline banner with a retry button.
- **Dead sockets**: a `ping` every 10 s; no `pong` within 6 s closes the socket and reconnects.
- **Waking up**: `visibilitychange`, `pageshow` and `online` events reconnect immediately, which covers phones that were locked.
- **Napping**: a tab hidden for 3 minutes closes its own socket (status `resting`), so a phone in a pocket doesn't keep the server awake. Showing the tab again reconnects at once, to the same seat.
- **Seat state on the server**: when a seat's last socket closes, the seat is marked disconnected and picking stops waiting for it (except the giftee, who keeps the clock and the grace period). A newer socket for the same seat replaces the older one (4001).

## Restarts

Netlify replaces every server instance at least once every 8 hours, and every deploy starts a new one. Games carry on across both.

```mermaid
sequenceDiagram
  participant P as Phones and TV
  participant A as Old instance
  participant B as Netlify Blobs
  participant N as New instance
  A->>A: onShutdown: pause clocks
  A->>B: save snapshot
  A->>P: close(1012)
  P->>N: reconnect, hello + seat token
  N->>B: load snapshot
  N->>N: restore room, clock paused
  N->>P: welcome: same seat and picks
  N->>N: clock resumes (5 s or more)
```

- **Snapshot format**: `{ v: 1, reason: "shutdown" | "drill" | "checkpoint", savedAt, instance, state }`.
- **Checkpoints**: besides shutdowns, a room is saved 1.5 s after each phase change and whenever its last socket leaves.
- **Restore**: only snapshots younger than 2 hours are used. Concurrent reconnects share one restore (a `restoring` map), so a room is never loaded twice.
- **Interrupted work**: if Tinsel was mid-decision, the restored room is still in `board`, and the decision runs again when the first player is back. If the finale's wish cards weren't written yet, they are written after the restore.
- **The drill**: `{ t: "drill" }` runs the same path for one room: snapshot (reason `drill`), drop the room from memory, close its sockets with 1012, rehydrate on reconnect. It's how judges can watch a restart without a deploy, and `npm run e2e` tests both the drill and a real SIGTERM restart.
- **Housekeeping**: `hub.sweep()` runs every minute. A room with no sockets and no activity for 45 minutes is dropped from memory (its snapshot can still bring it back within the 2-hour window). A room whose screens are still connected but which has had no moves for 20 minutes is paused: its sockets close with 4005, and a tap on Resume reconnects everyone who taps it.

## Storage

One Netlify Blobs store, `know-it-elf`, opened with `consistency: "strong"` (falling back to eventual consistency if strong reads aren't available).

| Key | Value | Written | Read |
|---|---|---|---|
| `<ctx>/snap/<CODE>` | Room snapshot | Phase changes, last socket leaving, drill, shutdown | Restoring a room |
| `<ctx>/cards/<token>` | Wish card | Finale | `GET /api/card/:token` |
| `<ctx>/stats/global` | Global counters | 5 s after a change, and on shutdown | `/api/stats` |
| `<ctx>/stats/gifts` | Per-gift tallies: shown, ranked 1st, top three, coal | 5 s after a reveal, and on shutdown | `/api/gifts` |

`<ctx>` is the deploy context (`production`, `deploy-preview`, `branch-deploy` or `dev`). Site-wide Blobs are shared by every deploy, so without the prefix a Deploy Preview would read and overwrite production's rooms and cards. Every key goes through `keys.*` in `netlify/server/store.ts`.

Stats are merged, not overwritten: a flush re-reads the stored counters and adds this instance's deltas, so a fresh instance can't reset them. If a flush fails, the deltas are kept for the next one. The gift tallies work the same way, and count each board once: the room remembers how far it has tallied (`talliedThrough`, part of the snapshot), so a restart mid-reveal can't count a board twice. Nani's scripted ranking is never counted.

A wish card is stored with `ownerHash`, the SHA-256 of a second token that only the player's own socket receives (`you.cardKey`, kept in `localStorage` as `kie:card:<token>`). `GET` strips the hash; `DELETE` needs the key. So anyone the link is shared with can look, and only the owner's device can delete.

Locally (`KIE_STORE=memory` or `KIE_STORE=file`), the same interface stores data in memory or in `.dev-blobs/`. If Blobs reports it isn't configured, the server logs a warning and keeps data in memory.

## Tinsel and the AI

```mermaid
flowchart TD
  A[Board phase starts] --> B{First turn of the game?}
  B -- yes --> H[Heuristic: practical prior]
  B -- no --> C{AI mode}
  C -- off / napping / resting / over the limits --> H2[Heuristic: notebook + line + prior]
  C -- gateway / direct --> D[Gemini: rank 3 ids + one line, 4 s timeout]
  D -- valid ids --> E[AI ranking]
  D -- error, timeout, bad ids --> H2
  H & H2 & E --> F{Party?}
  F -- yes --> G[Handicap: #1 with p, else #2]
  F -- no --> I[#1]
  G & I --> S["Seal: sha256(pick:salt)"]
```

| Setting | Value |
|---|---|
| Mode | `gateway` when Netlify injects `GEMINI_API_KEY` (AI Gateway); `direct` when `KIE_GEMINI_KEY` is set (local development); `off` with neither, or with `AI_KILL=1`; `napping` after repeated errors; `resting` once the day's calls are used |
| Model | `gemini-3.5-flash-lite` (env `TINSEL_MODEL`), falling back to `gemini-3.1-flash-lite` (env `TINSEL_FALLBACK_MODEL`) if the first is not found |
| Timeout | 4 s per call (env `TINSEL_TIMEOUT_MS`) |
| Rate cap | 60 calls a minute, and 3,000 a day (UTC, env `TINSEL_DAILY_CALLS`), per instance. The rooms one network opened share at most 300 of the day's calls (env `TINSEL_NETWORK_DAILY_CALLS`), so one bot can't spend them all. The counts start again after a restart, so they're a ceiling on a bad day rather than an exact budget |
| Circuit breaker | 3 errors within a minute: 10 minutes of heuristic only |
| Output | JSON schema: `ranking` (3 card ids) and `read` (one line), temperature 0.4, at most 220 tokens |
| Wish-card line | A second schema: one sentence, at most 140 characters, 120 tokens |

**What the model sees**: the board (ids, names, kinds, tags), the notebook lines for the giftee ("Leans towards experiences and vouchers", "Coaled 'Coffee-table book'"), and the optional line. Never a name: the giftee is "this player" (or "Nani, a 72-year-old grandmother"). **What comes back is checked**: ids must be on the board and unique (at least two valid), and the line is trimmed, capped and run through the word filter. Anything else falls back to the heuristic, which uses the same inputs.

The local key is named `KIE_GEMINI_KEY` on purpose: Netlify doesn't inject AI Gateway variables if `GEMINI_API_KEY` is already set, so our own key could otherwise shadow the Gateway in production.

## Security and limits

| Limit | Value | Where |
|---|---|---|
| Sockets per instance | 150 | `hub.LIMITS.maxSockets` |
| Rooms per instance | 80 | `hub.LIMITS.maxRooms` |
| Humans per party | 8 | `engine.LIMITS.maxHumans` |
| Message size | 4 KB | `hub.LIMITS.maxMessageBytes` |
| Messages per socket | 40 per 10 s | `hub.LIMITS.messagesPer10s` |
| `hello` deadline | 10 s | `hub.LIMITS.helloTimeoutMs` |
| Sockets per network | 24 (a party on one Wi-Fi needs about ten). A network is an IPv4 address or an IPv6 /64; an unknown address isn't limited | `hub.LIMITS.socketsPerIp`, `networkKey()` in `limits.ts` |
| Party rooms per IP | 10 a minute, 40 an hour | `RateLimit` in `index.ts` |
| Solo games per network | 12 per 10 minutes | `hub.LIMITS.soloRoomsPerIp` |
| Failed `hello`s per socket | 5, then close 4008 | `hub.LIMITS.failedHellos` |
| Unknown room codes | remembered for 30 s, so guesses don't each read Blobs | `missing` in `hub.ts` |
| Restart drills | one per room per 15 s | `hub.LIMITS.drillCooldownMs` |
| Snapshot restore window | 2 h | `hub.LIMITS.snapshotMaxAgeMs` |
| Idle room in memory | 45 min, or 1 min when the server is full | `hub.LIMITS.idleRoomMs`, `evictAfterMs` |
| Quiet room with screens connected | paused after 20 min with no moves (close 4005) | `hub.LIMITS.quietRoomMs` |
| AI calls | 60 a minute, 3,000 a day, and 300 a day for the rooms one network opened | `ai.ts` (`allowCall`) |

- **Tokens** are 128-bit random values (`base64url`, 22 characters). The server stores only their SHA-256 hashes. A seat token is the only way to act as that seat; the host token is the only way to drive a party.
- **Wish-card links** are unguessable 128-bit tokens. Malformed tokens get a 404 before storage is touched. Deleting needs the owner's key as well as the link.
- **Full server**: when all 80 rooms are taken, the room that has gone longest with nobody connected (at least a minute) is saved to Blobs and dropped from memory, as on a restart; if its players come back, it's restored from the snapshot. So filling the server with abandoned rooms doesn't lock everyone out.
- **Input**: every client field is re-validated on the server. Names and lines are filtered (see [GAME-DESIGN.md](GAME-DESIGN.md#names-words-and-safety)), including invisible characters, right-to-left overrides, cut-off emoji, stacks of combining marks and the elves' own names.
- **Same origin**: the app, the API and the socket share one origin, so there is no CORS to configure.
- **Headers**: a Content Security Policy (scripts, styles, fonts and photos from this site only; no inline scripts; `frame-ancestors 'none'`), `X-Frame-Options: DENY` so the hold-to-delete button can't be clickjacked, `Cross-Origin-Opener-Policy: same-origin`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security` for a year, and a `Permissions-Policy` that turns off camera, microphone and geolocation.

Every one of these came out of a red-team pass; [SECURITY-REVIEW.md](SECURITY-REVIEW.md) lists what was tried, what got through and what changed.

Netlify Server on the Free plan runs **one small instance**. The limits above keep that instance comfortable: a few dozen parties at once is plenty for a holiday game, and the 503 paths make a full instance fail politely.

## What it costs to run

Netlify bills in credits: 15 per production deploy, a little per GB of bandwidth and per 10,000 requests, and AI Gateway calls by the dollar. Netlify Server's compute is free during Early Access; after that, an instance is billed for the time it's running. So the game is built to send little, cache what it can and let the server stop.

| Lever | What it saves |
|---|---|
| `scale: { max: 1 }`, `size: "small"` | At most one 1 GB instance, whatever the plan |
| Scale to zero | An instance stops 5 minutes after its last request and connection. Quiet rooms close their sockets after 20 minutes (4005) and hidden tabs after 3, so a forgotten TV or phone doesn't keep it running |
| CDN-cached reads | `/api/stats` and `/api/gifts` are answered from Netlify's durable cache, whatever the query string, so readers don't wake the server |
| `/how` polls only while visible | Every 5 seconds, and not at all in a background tab |
| Static caching | Hashed files under `/assets/` are `immutable` for a year; photos are cached for a week, in two WebP sizes so a browser only fetches the big one when the screen needs it |
| The cheapest model, with limits | `gemini-3.5-flash-lite`, 4 s timeouts, 60 calls a minute, 3,000 a day and 300 a day per network; past those, the heuristic elf plays for free |
| Builds only when the site changes | `scripts/netlify-ignore.sh` (the `ignore` command in `netlify.toml`) skips production deploys when a commit only touches CI, tests, the browser checks, the status worker or `SECURITY.md`. Deploy Previews are free, so pull requests still get one |

The optional status page in `ops/status` is written and tested but not deployed. It would run on Cloudflare Workers, not Netlify, and checks the static pages every 10 minutes (the CDN answers) and the game server only every 3 hours, because each of those checks wakes it. Its own visitors cost almost nothing: each page sits in Cloudflare's edge cache for a minute, one address gets 120 requests a minute, and other paths never touch KV. See [`ops/status`](../ops/status/README.md).

## The front end

- **React 19 + Vite 8**, a 50-line router (`src/lib/router.ts`) and no other runtime framework.
- **Screens**: `Landing`, `Solo`, `Host` (the TV), `Join` (the phone controller), `Card` (wish card), `How` (under the hood, with live stats and a seal checker).
- **Photos and marks**: every gift is a real photo (`public/gifts/`, square WebP at 480 and 960 px, served with `srcset` and lazy loading, on its own average colour while it loads). The marks that land on a photo (rank badges, coal, player avatars, Tinsel's sealed guess) and the logo are small components in `src/components/Marks.tsx` and `src/art/Art.tsx`. Each gift's Lucide icon (`src/lib/icons.generated.tsx`) stays as the fallback when a photo is missing.
- **Animated pieces**: the seal check, the score counter, tap sparks, hold-to-delete and the shredder are React Bits components in `src/components/bits/`, kept with their licence.
- **Code splitting**: only the landing page ships in the first bundle; every other screen, and the game's heavier pieces (`src/components/game.tsx`, Motion, the QR code), load when you open a game.
- **Sound**: short synthesised cues (seal, reveal, win) in `src/lib/sound.ts`, using Web Audio. Nothing to download.
- **Fonts**: Figtree (one variable file for every weight) and JetBrains Mono for hashes, self-hosted through Fontsource, so no third-party font requests.
- **TV niceties**: a QR code to join (`qrcode`), a screen wake lock, and a big countdown ring.
- **Seal check**: `src/lib/hash.ts` recomputes `SHA-256(pick:salt)` with `crypto.subtle` at every reveal.
- **The unwrap**: `GiftWrap` in `ui.tsx` is CSS only (three papers from the tokens, a bow in SVG), opened by a `data-open` attribute so the paper comes off with transitions. The reveal waits `LEAD_MS` (0.7 s) before the first mark; phones compute when the TV will reach their pick (`LEAD_MS + step × STEP_MS`, from the server's phase clock) and wait for it (`PhoneResult` in `Join.tsx`).
- **The wish-card picture**: `src/lib/wishImage.ts` draws the card on a 1080×1920 canvas with the site's own photos, font and token colours, while the page is idle, so phones can open the share sheet straight from the tap.
- **Small things**: letter keys (A to H) on boards, `navigator.vibrate` buzzes (`src/lib/haptics.ts`, muted with the sound), and print styles for the wish card.

For decisions and trade-offs, see [DECISIONS.md](DECISIONS.md). For failure handling, see [EDGE-CASES.md](EDGE-CASES.md).
