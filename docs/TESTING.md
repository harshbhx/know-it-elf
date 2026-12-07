# Testing

Four layers, from fastest to slowest. Run the first three before every commit; run the chaos checks on a Deploy Preview before a production deploy.

| Layer | Command | Time | What it proves |
|---|---|---|---|
| Types | `npm run typecheck` | ~5 s | The engine, server, protocol and UI agree on every type |
| Unit | `npm test` | ~2 s | Rules, scoring, elves, filters, deck coverage, snapshots, views, the gift tallies, the server's defences, the AI limits and the status worker |
| End to end | `npm run e2e` | ~20 s | Real WebSockets against the real server entry, including a real restart |
| Deck | `npm run check:deck` | ~1 s | Every kind, tier and region has enough gifts; icons are generated |
| Design | `npm run lint:design` and `npm run tokens -- --check` | ~2 s | `DESIGN.md` has no broken references or low-contrast pairs, and the token files match it |
| Docs | `npm run docs -- --strict` | ~3 s | Every page builds and every Mermaid diagram has its SVG |
| Browser tours | `python3 scripts/browser/solo_tour.py` and `party_tour.py` | ~1 min each | The UI plays a whole game on a desktop, a TV and three phones with no page errors |
| Security and accessibility | `python3 scripts/browser/security_check.py` and `a11y_scan.py` | ~1 min each | The game works under the Content Security Policy; only the owner can delete a wish card; axe finds nothing |
| Chaos checks | by hand, on a Deploy Preview | ~20 min | Netlify itself: Blobs, AI Gateway, restarts, real phones |

CI runs everything except the chaos checks on every push and pull request (`.github/workflows/ci.yml`). Its `browser` job builds the site, starts the local server with the AI off, plays both tours, the CSP check and the axe scan in Chromium, and keeps the screenshots as a build artifact for 14 days. The run's summary lists every JavaScript and CSS file with its gzipped size. CodeQL (`.github/workflows/codeql.yml`) scans the TypeScript and the workflows on every push, every pull request and once a week.

## Unit tests (`tests/`)

| File | Covers |
|---|---|
| `engine.test.ts` | Scoring every outcome; a full 4-player party to the finale; two laps and helper elves for small groups; never waiting for a disconnected giver; the silent-giftee grace and skip; removing the giftee mid-turn; late joiners; bad rankings and picks; the 8-player limit; **hiding picks and rankings until the reveal**; Beat-the-Elf only for strictly better humans; spreading awards; the solo arc with its wish card; freezing timers in snapshots; never resuming with less than 5 s; validating the elf's ranking; `waitingFor`; and the pre-judging audit fixes: a solo board stays open when the phone drops, used gifts are tracked by sub-kind, Tinsel's read names the gift it sealed, no awards for removed players, removing the giftee during the board skips the turn, and a checkpoint restore is quiet |
| `elves.test.ts` | The word filter (blocks abuse without blocking names like "Gandhi" or words like "skill"); cleaning names and lines; tags from a line; the cold practical guess; learning from a reveal; following the line; stable Sprig and Holly picks; the handicap after two wins and two losses; a 50 to 70% top-pick rate over many turns |
| `gifts.test.ts` | The most-wanted tallies: a board counts once even when the reveal is sent again or the room is restored, Nani's ranking never counts, and counts add to what another instance wrote |
| `hub.test.ts` | The server's defences, with fake sockets: five failed `hello`s close the socket; 24 sockets per network (IPv6 by /64, unknown addresses never limited); 12 solo games per network per 10 minutes; a full server puts away its idlest room and brings it back; one restart drill at a time; no AI error text in public stats; a room with no moves for 20 minutes is paused with 4005 and its player can resume it; restarts and races: a real shutdown keeps its snapshot (no checkpoint overwrites it), a tap during a drill's write is dropped cleanly, the drill keeps the room's network for the AI share, a name that isn't a string leaves no orphan room, solo games can't kick, a doubled `hello` binds one seat and a doubled Next still shows the scores |
| `ai.test.ts` | Tinsel's call limits: 60 a minute, the daily cap and its reset at midnight UTC, one network's share of the day, `resting` once the day's calls are used, and the kill switch winning over both |
| `status.test.ts` | The status worker in `ops/status`, with a fake KV and a fake site: the server checked on the first run and then every 3 hours, a bad body, a 500 and no answer all count as down, hourly bars, the badge, the page's CSP, three days of samples, a broken KV value, other paths answered without reading KV, the rate limit and the safety headers |
| `deck.test.ts` | Unique ids and brand-free, family-safe names; every icon exists in Lucide; coverage for every kind, tier and region; valid 8-card boards for 3,000 seeds; deterministic boards; the solo boards and Nani; budget labels |

## End to end (`scripts/e2e.ts`)

Starts `scripts/dev-server.ts` on port 8799 with a file-backed store and the AI off, then plays over real WebSockets:

1. **Solo game**: two boards and Nani's board, checking that Tinsel sealed before each ranking, that every seal verifies, that the notebook fills in, and that the wish card exists, reads back and deletes.
2. **Restart drill**: snapshot → 1012 → rehydrate, with the same board afterwards.
3. **Party game**: a fake host is rejected, a player is kicked, a pick in the lobby and a non-JSON message are rejected, then three players play six turns (two laps). Every seal verifies, every turn counts for Humans vs Elf, awards exist, and every player gets a wish card.
4. **Real restart**: mid-turn, the server process gets SIGTERM. `onShutdown` snapshots the room and closes sockets with 1012. A brand-new process starts, the TV and both players reconnect with their tokens, and the test checks the same seats, the giver's sealed pick, a resumed (not expired) clock, and that the pick made before the restart scores after it.

Step 4 needs Linux or macOS. On Windows, Node can't deliver SIGTERM to a child process: it ends the process at once, `onShutdown` never runs, and the sockets close with 1006, so the check fails. Steps 1 to 3 pass on Windows, and CI runs all four on Linux.

## Browser tours (`scripts/browser/`)

Playwright scripts that play the real UI against a running server and save screenshots. They need Python 3 and Playwright (`pip install playwright && playwright install chromium`).

```bash
npm run preview                                  # builds and serves on :8788
python3 scripts/browser/solo_tour.py             # desktop: landing, /how, a full solo game, the wish card
python3 scripts/browser/party_tour.py            # a TV and three phones: lobby, six turns, finale, wish card
```

Set `KIE_BASE` to test another URL (a Deploy Preview, for example) and `KIE_SHOTS` to choose the screenshot folder (default `shots/`). Both scripts exit with code 1 if the page logged an error.

## Security and accessibility checks

Two more Playwright scripts, run the same way as the tours. See [SECURITY-REVIEW.md](SECURITY-REVIEW.md) for what they found the first time.

- `security_check.py` serves every page with the Content Security Policy from `netlify.toml` (the local server doesn't send it) and plays a solo game to the wish card: no CSP violations, the confetti's `blob:` worker runs, the picture downloads, the owner sees "Hold to delete" and someone opening the shared link doesn't.
- `a11y_scan.py` runs [axe](https://github.com/dequelabs/axe-core) (a dev dependency) on the front page, `/how`, `/join`, `/solo`, the docs, the 404 page, a board and a reveal, for WCAG 2.1 A and AA and best practices.

## Chaos checks on a Deploy Preview

Open a PR so Netlify builds a Deploy Preview with its own server. Use a laptop as the TV and at least two real phones (one iPhone, one Android). Numbers match the "Checked by" column in [EDGE-CASES.md](EDGE-CASES.md).

| # | Do this | Expect |
|---|---|---|
| 1 | Start a party. Mid-turn, lock one phone for 40 s, then unlock it | The phone is back in its seat within a second or two; its sealed pick is still sealed |
| 2 | Put a phone in airplane mode for 10 s mid-turn | "Reconnecting…", then back in the same seat. The game didn't wait for it |
| 3 | Mid-turn, push an empty commit to the PR branch (or press "Restart this game's server" in solo) | Everyone sees "restarting" briefly and lands back in the same turn with picks kept. `/how` counts the restart |
| 4 | Open the same `/join` link in two tabs on one phone | The newer tab plays; the older one says the game is open somewhere else |
| 5 | Refresh the TV during a reveal; open its `/host/CODE` URL on another laptop | The TV comes back as host; the other laptop is offered "Join room" instead |
| 6 | Leave the preview idle for 10 minutes, then load it | It loads within a few seconds (a cold start) and a solo game works |
| 7 | Set `AI_KILL=1` for Deploy Previews and redeploy | Tinsel still plays; `/how` shows the AI as off |
| 8 | Play a game on the preview, then open production `/how` | Production's counters didn't move (Blob keys are per deploy context) |

Also check on the preview: `/how` shows **store: blobs** and the AI mode; a wish-card link opens on another device and deletes; `curl -I <preview>/nope` returns 404; `curl <preview>/api/health` returns `ok: true`.

## Devices

| Role | Check on |
|---|---|
| TV / host | Chrome and Safari on a laptop at 1440 × 900 and on a 1080p screen; Firefox once |
| Phones | Safari on iPhone, Chrome on Android, plus one in-app browser (Instagram or WhatsApp) |
| Solo | A phone (390 px wide) and a laptop |
| Accessibility | Keyboard-only through a solo game; VoiceOver on the phone controller; `prefers-reduced-motion` on |

## Go/no-go before submitting

- [ ] `npm run typecheck && npm test && npm run e2e && npm run check:deck && npm run tokens -- --check` pass on `main`
- [ ] CI (including the `browser` job) and CodeQL are green on the commit being deployed
- [ ] Production `/how` shows **store: blobs** and **AI: gateway** after the first production deploy
- [ ] A solo game on production ends with a wish card, and the seal says "Seal checked" on every reveal
- [ ] A 3-phone party on production finishes all six turns
- [ ] The restart drill works on production
- [ ] `https://elf.byharsh.cv` has a valid certificate; `/api/health` answers
- [ ] The social preview (`og.png`) shows when the link is pasted into a chat
- [ ] The docs site at `/docs` loads and its links work
- [ ] (Only if the optional status page in `ops/status` is deployed) `https://elf-status.byharsh.cv` says "Everything's up"
- [ ] Deploys are locked after the final production deploy
