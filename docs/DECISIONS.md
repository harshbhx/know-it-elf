# Decisions

Short records of the choices that shaped Know-It-Elf, with what we gave up. Newest last.

## 1. One long-running server instead of functions plus a realtime service

**Decision:** run the game on Netlify Server: one Node process with rooms in memory and WebSockets.

**Why:** a party game needs three things serverless functions can't hold between requests: open sockets to every screen, clocks that fire on time, and secrets (sealed picks) that must never reach a browser early. With functions we would have needed a separate realtime service and a database for every tap. Netlify Server gives all three on the platform the static app already lives on.

**Trade-off:** state lives in one process, so restarts had to be designed for (decision 3). On the Free plan there is a single small instance, which caps concurrency (see the limits in [ARCHITECTURE.md](ARCHITECTURE.md#security-and-limits)).

## 2. A pure engine, a thin hub

**Decision:** all rules live in `shared/engine.ts`, which takes `now` as an argument and does no I/O. Sockets, timers, Blobs and the AI live in `netlify/server/hub.ts`.

**Why:** the rules are tested without servers or clocks (33 unit tests run in about a second), snapshots are plain JSON, and the restore path is just "load the state, pause the clock".

## 3. Snapshot on shutdown, rehydrate on reconnect

**Decision:** on `onShutdown`, pause every clock, write every room to Netlify Blobs and close sockets with 1012. A new instance restores a room the first time one of its players reconnects. Rooms are also checkpointed after each phase change.

**Why:** instances are replaced at least every 8 hours and on every deploy. A database write on every tap would cost latency and complexity for a game that only needs to survive the occasional restart. The client already reconnects on any close, so 1012 just makes it immediate.

**Trade-off:** anything that happens between the last checkpoint and a hard crash (not a graceful shutdown) is lost. Graceful shutdowns, which are what Netlify does on deploys and replacements, lose nothing.

## 4. Seal the elf's guess with a hash

**Decision:** Tinsel decides first; the server shows `SHA-256(pick:salt)` before anyone's pick is revealed, then publishes the pick and salt, and the browser verifies.

**Why:** an AI rival that "wins" is only fun if players believe it didn't peek. A commitment scheme makes that checkable rather than a promise, and it's a nice thing to show judges.

## 5. Heuristic first, AI on top

**Decision:** Tinsel always has a deterministic heuristic answer ready (practical prior + notebook + line). The AI is asked only when the notebook has something to say, with a 4-second timeout, a circuit breaker, a rate cap and a kill switch.

**Why:** the game must never wait on a model or break when a quota runs out during judging. The first turn is cold on purpose, so players can watch Tinsel learn.

## 6. A disclosed handicap

**Decision:** in party games Tinsel plays its own #1 60% of the time (30% after two elf wins, 85% after two human wins). Solo has no handicap.

**Why:** a rival that always wins kills the mood by turn three; one that never wins is pointless. We target humans winning about 55 to 65% of turns and say so on `/how`.

## 7. No accounts

**Decision:** seats are held by random tokens in `localStorage`; the host by a host token. Wish cards are unguessable links.

**Why:** party games die at a sign-up screen. Tokens give the same continuity (refresh, reconnect, another tab) without collecting anything.

**Trade-off:** clearing site data or switching browsers mid-game loses the seat. The player can rejoin as a new seat.

## 8. Deploy-context prefixes on Blob keys

**Decision:** every key starts with the deploy context (`production/…`, `deploy-preview/…`).

**Why:** site-wide Blobs are shared by every deploy. Without the prefix, testing a Deploy Preview would touch production's rooms, cards and stats.

## 9. A curated, brand-free deck

**Decision:** 100 hand-written gift ideas with kinds, tiers, regions and tags, rather than AI-generated or shop-linked gifts.

**Why:** boards must be fair (the same mix of kinds every time), family-safe, budget-consistent and fast. A fixed deck also makes the AI's job small and checkable: it ranks ids, it doesn't invent gifts.

## 10. Explicit client routes, no catch-all

**Decision:** `netlify.toml` lists each client route; unknown paths get `404.html`.

**Why:** Netlify applies rewrites before the server, so a catch-all would swallow `/api/*` and `/ws`. It's the single easiest way to break the game, so it's in `AGENTS.md` too.

## 11. Original art, synthesised sound, self-hosted fonts

**Decision:** all illustrations are hand-written SVG; sounds are generated with Web Audio; fonts are bundled through Fontsource; icons are Lucide (ISC). The few animated components we didn't write ourselves come from React Bits and keep their licence beside them.

**Why:** no licensing questions, no third-party requests (good for privacy), a small download and a consistent look.

## 12. One design system file, generated tokens

**Decision:** `DESIGN.md` (in the design.md format) holds every color, type style, radius and space; `npm run tokens` generates `src/styles/tokens.css` and `design/tokens.json`, and CI fails when they drift. The game and the docs site read the same tokens.

**Why:** a design system that lives in one place can be linted (`npm run lint:design` checks references and contrast), exported to other tools (getdesign.md's `export_tokens` produces the same variable names), and changed without hunting through CSS.

## 13. Docs built from the repo's Markdown

**Decision:** the docs site at `/docs` is generated at build time from `README.md`, `DESIGN.md`, `AGENTS.md` and `docs/*.md`, with code highlighted and Mermaid diagrams inlined as pre-rendered SVG.

**Why:** GitHub readers and site readers see the same words, so the two can't drift. Highlighting and diagrams at build time keep the pages fast: no client-side Markdown, no 3 MB diagram library.

## 14. The Wish Book: a catalog people mark up

**Decision:** the second version of the design treats every board as a page from a holiday gift catalog. Pages are white and printed in two inks (fir green and marker red). All the colour and motion come from the marks people make: the giftee's red marker circles and coal X, friends' coloured stickers, Tinsel's gold foil seal and a highlighter for "you". Gifts carry letter keys (A to H) that are the same on the TV and every phone.

**Why:** the first version (plum night, gold buttons, cartoon elves) worked, but it read like a generic party-game template. The catalog comes straight from the game's subject, and each mark maps to one player's action, so the screen explains the game without labels: you can see who circled, who guessed and that the elf's guess was sealed. Letter keys let a table talk about the board ("I'd get C") without reading names across a room.

**Cost:** marks are drawn as seeded SVG, which is more code than badges, and red had to give up being a general accent (it's only the giftee's marker and the one primary button). Red on fir fails 3:1, so the primary button carries a white die-cut edge.

## 15. Only the front page in the first download

**Decision:** every screen except the landing page is loaded on demand (`React.lazy`), and the game's heavier pieces (React Bits components, Motion, the QR code) live in `src/components/game.tsx`, which only game screens import.

**Why:** most visitors land on the front page from a link, often on a phone. Splitting cut the first JavaScript download from about 480 KB to about 290 KB (95 KB gzipped); the game chunk loads while you type your name.

**Cost:** a short blank moment the first time a game screen opens on a slow connection.

## 16. A real company's design system, and real photos

**Decision:** the third version of the design follows Airbnb's design system, taken from its analysis on getdesign.md, and gives every one of the 100 gifts a real photo. Boards are pages of listings: square photos with soft corners, a letter key in a white pill, marks where Airbnb puts its heart, and two quiet lines of text. A white canvas, ink type in Figtree, one red (Ribbon) per screen and one shadow. Tinsel gets its own green, the way Airbnb keeps purple for Luxe. The photos were picked by hand from Openverse (CC0 stock first, then Creative Commons photos from Flickr and Wikimedia Commons), cropped square and credited one by one.

**Why:** the Wish Book still looked made-up next to products people use every day. A round of Know-It-Elf is shopping for someone, and the best shopping interfaces sell with photography and restraint, so borrowing a proven marketplace system made every screen read as a real product, and the photos make each gift something you can picture owning. Using a documented system also meant fewer decisions to defend: the rules for type, radius, spacing and elevation came with it.

**Cost:** about 6.6 MB of photos in the repo (each board only loads its eight, about 30 KB each), a credits page to keep in step with the deck, and one more thing to check when adding a gift: it needs a photo with no logos. Airbnb's own font, Cereal, is licensed, so Figtree stands in, and Airbnb's Rausch red was swapped for a red that passes WCAG AA with white text.

## 17. The reveal is an unwrapping, and the server learns what people want

**Decision:** the reveal opens on a board of wrapped presents, and each mark unwraps its gift, worst first. Phones keep a guesser's own pick wrapped until the TV gets to it. The server tallies every revealed board (on the board, ranked 1st, top three, coal) and the front page shows the gifts giftees rank highest.

**Why:** the reveal is the moment the game builds to, and it's a gift exchange, so it should feel like opening presents rather than reading results. Holding each phone's result until the TV unwraps it keeps everyone looking at the same screen at the same moment. The tallies use what only a long-lived server can see, every room at once, and turn hundreds of small choices into something useful for anyone buying a present.

**Cost:** 700 ms more per reveal (the board sits wrapped for a beat), a tally file in Blobs that has to count each board exactly once across restarts, and a section on the front page that only appears once there are enough boards to mean something.

## 18. Red team, then blue team

**Decision:** before submitting, the game was attacked on purpose (sockets, rooms, codes, names, the API, the page itself), and every finding was fixed with a test. [SECURITY-REVIEW.md](SECURITY-REVIEW.md) is the record.

**Why:** a party game on one small server is easy to knock over: before the fixes, one laptop could fill all 80 rooms in a few seconds and lock everyone out for 45 minutes, or hold all 150 sockets. A judge, a friend or a bored stranger would only need to try once.

**Cost:** per-IP limits that a big party on one Wi-Fi could in theory brush against (set for a household: 24 sockets, 12 solo games per 10 minutes), and a wish card can only be deleted from the device that played.


## 19. Let the server sleep

**Decision:** the server is pinned to one small instance (`scale: { max: 1 }`, `size: "small"`), and everything that doesn't need it stays away from it: the front page's "most wanted" list and the How page's numbers come from Netlify's durable CDN cache, the How page only polls while it's on screen, a hidden tab lets go of its socket after 3 minutes, and a room with no moves for 20 minutes is paused until someone taps Resume. Production deploys are skipped when a commit can't change the site, and Tinsel has a daily cap on AI calls.

**Why:** Netlify Server stops an instance 5 minutes after its last request and connection, and that's where the savings are: a TV left on the finale, a phone in a pocket or a crawler reading `/how` would otherwise keep a server running all night for nobody. Credits pay for deploys, requests, bandwidth and AI, so each lever cuts one of them without changing how the game feels while people are playing.

**Cost:** someone who comes back to a paused party taps Resume, and the How page's numbers can be a few seconds old. The CDN copies make the "most wanted" list up to about ten minutes behind, which is fine for something built from hundreds of boards. Past 3,000 AI calls in a day, Tinsel plays on the heuristic until midnight UTC.

## 20. Watch it from somewhere else

**Decision:** a Cloudflare Worker on a Cron Trigger checks the site every 10 minutes and the game server every 3 hours, keeps three days of results in Workers KV, and serves a status page, a JSON feed and a badge at `elf-status.byharsh.cv`. GitHub does the rest of the watching: CodeQL on every push, a browser job that plays the game under the real Content Security Policy and runs axe, and private vulnerability reporting.

**Why:** a monitor that runs on the platform it watches goes down with it, and judges will open the site at times nobody is looking. Cloudflare already serves the domain's DNS, Workers, Cron Triggers and KV are free at this size, and the page shows something worth seeing about Netlify Server: how long it takes to wake from zero.

**Cost:** one more thing to deploy (`npx wrangler deploy` in `ops/status`) and about 300 requests a day to the site. The server is checked only every 3 hours because each check wakes it, so a server outage can take that long to show.

**Update, 7 December:** we did not deploy it for judging. Even one check every 3 hours wakes the server and spends credits, and a failed check made while fixing the site would keep the page at "down" for hours. The Worker and its tests stay in the repo for anyone who wants it.

## 21. A game stage, and one more audit before judging

**Decision:** the game screens (the TV, the phones and solo) sit on a soft grey stage with white cards, so each thing on screen is a separate, readable component: a turn tracker, a big ring or bar timer, a "Locked in" rail that shows who is still thinking, a spotlight that announces each unwrapped gift with its points, a leaderboard with bars and this turn's points, a podium and award cards. The landing page and the catalog boards keep decision 16's look. Before the redesign, the server, the engine and the client were audited again, and every finding was fixed with a test or a row in [EDGE-CASES.md](EDGE-CASES.md).

**Why:** a party game is watched from a sofa. The old screens had the right content, but everything was text on white, so the TV didn't say whose turn it was, how long was left or who was winning from across the room. The audit found 25 real problems, from a shutdown that could overwrite its own snapshot to a phone that never noticed a dead socket, and judges are the people most likely to try the edge cases.

**Cost:** about 900 lines of stage CSS (all from the existing tokens, no new colours or sizes), and a `next` message that now names its phase and turn, so a stale tap is ignored instead of skipping the scores.
