# Edge cases

Everything we thought could go wrong at a real party, what the game does about it, and how we know. "Unit" means `npm test`, "e2e" means `npm run e2e`, "tour" means the browser tours in `scripts/browser/`, and "chaos" means the manual checks in [TESTING.md](TESTING.md#chaos-checks-on-a-deploy-preview).

## Connections

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| A phone locks or the tab sleeps mid-turn | The socket closes and the seat is marked offline. The game doesn't wait for an offline giver. When the screen wakes, the client reconnects at once with its seat token and gets the same seat and its sealed pick back. | `socket.ts` wake handlers, `hub.detach`/`bind`, `engine.waitingFor` | unit "never waits for a disconnected giver", chaos 1 |
| Wi-Fi drops for a few seconds | Reconnects with backoff (250 ms doubling to 4 s, 12 tries, about 35 s), then shows an offline banner with a retry button | `socket.ts scheduleRetry`, `ConnectionBanner` | chaos 2 |
| The socket dies silently (Wi-Fi to mobile data) | No pong within 6 s: the client lets the socket go and reconnects at once, without waiting the minute a browser can take to report the close | `socket.ts` heartbeat | |
| A reconnect is refused (the room is gone after a restart) | The screen says the room has closed instead of retrying every few seconds | `socket.ts` (`welcomed`) | |
| The socket is dead but the browser hasn't noticed | Ping every 10 s; no pong within 6 s closes the socket and reconnects | `socket.ts` ping timer | chaos 2 |
| The same seat is opened in two tabs or on two devices | The newest connection wins; the older one gets close code 4001 and an "Open in another tab" screen with a "Play here instead" button, without a retry loop. Nothing is cleared, so either tab can take the seat back | `hub.bind`, `socket.ts`, `ElsewhereNotice` | chaos 4 |
| A button is tapped twice (Next, Lock in) | "Next" carries the phase and turn it was pressed on, and the server ignores a stale one, so a double tap can't skip the scores. Lock-in buttons send once per board | `hub` `next`, `useSendOnce` | unit "ignores a doubled Next" |
| The host taps "Skip to scores" | Phones show their result at once instead of waiting for the unwrapping they skipped | `Join.tsx PhoneResult` | |
| The TV refreshes | It reconnects as host with the host token saved for that room | `Host.tsx`, `hub.hello` | chaos 5 |
| Someone opens the host link on another device | "This screen isn't the host" with a button to join as a player instead | `Host.tsx` | chaos 5 |
| Everyone leaves the room | The clock freezes and the room is checkpointed. It resumes when someone returns, with at least 5 s left. | `hub.detach`, `engine.resumeTimer` | unit "never resumes with less than five seconds" |
| A socket connects but never says hello | Closed with 4000 after 10 s | `hub.attach` | |
| The server is at 150 sockets | `/ws` answers 503; clients back off and retry | `index.ts` | |
| One network opens dozens of sockets | The 25th socket from one IP gets a 429; everyone else can still connect | `hub.tooManyFrom` | unit "caps the sockets one network can hold", e2e |
| A phone sits in a pocket with the game open | After 3 minutes hidden, the tab closes its own socket so the server can sleep. Showing it again reconnects at once, to the same seat. A tab opened in the background starts its timer at once | `socket.ts` nap timer | |
| A TV is left on the finale overnight | After 20 minutes with no moves, the server closes the room's sockets with 4005. The screen says "Paused while nobody was playing" and a tap on Resume reconnects it | `hub.sweep`, `ConnectionBanner` | unit "pauses a room that's gone quiet" |
| Too many solo games from one network | The 13th `hello` in 10 minutes gets `slow-down`, and the client stops retrying instead of hammering the server | `hub.hello`, `socket.ts` `FATAL` | unit "limits how many solo games one network starts" |

## Players and seats

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| A 9th player tries to join | "This room is full (8 players)" | `engine.addHuman` | unit "limits a party to 8 humans" |
| Someone joins after the game started | They get a seat, can guess from the current turn, and get a giftee turn at the end of the order | `engine.addHuman` | unit "gives late joiners a giftee turn" |
| Someone joins a finished game | "This game has finished. Start a new one!" | `engine.addHuman` | |
| A wrong or mistyped room code | "That room code doesn't look right" or "We couldn't find that room" | `hub.hello` | |
| A solo game's code is used to join | "That's a solo game." | `hub.hello` | |
| The host removes a player | The player is told and disconnected (4003). Their future giftee turns are dropped; if they were the giftee mid-turn, the turn is skipped. | `engine.removeSeat`, `hub` kick | unit "skips the turn when the host removes the giftee mid-turn", e2e party |
| A player tries a host action (start, next, kick, drill) | `not-host` error | `hub.requireHost` | e2e party ("fake host rejected") |
| Two players pick the same name | The second gets a generated holiday name | `engine.uniqueName` | |
| A name is blank, a link, a phone number or rude | Replaced with a generated name; a bad "This month I'm…" line is dropped | `names.cleanName`, `cleanLine` | unit "cleans names and lines", "blocks abuse without blocking ordinary names" |
| Only one or two humans | Sprig (and Holly for one human) join so every turn has at least three guessers; small groups play two laps | `engine.startGame` | unit "gives small groups two laps and adds helper elves" |
| A turn where only elves guess (one-human party) | Scored as usual, but it doesn't count for Humans vs Elf | `engine.finishPicking` | |

## Turns and timing

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| The giftee doesn't rank within 30 s | One 15 s grace period, then the turn is skipped with no points, and the game moves on | `engine.finishPicking` | unit "gives a silent giftee one grace period, then skips the turn" |
| A giver doesn't pick in time | The reveal starts without them; they score 0 that turn | `engine.finishPicking` | |
| Everyone locks in early | The reveal starts at once | `engine.maybeFinishPicking` | e2e party |
| A giver picks the coal | −1 for them, shown first in the reveal | `engine.pointsFor` | unit "scores every outcome" |
| The same card twice in a ranking, coal inside the top three, or a card from another board | Rejected with a clear message (`bad-ranking`, `bad-coal`, `bad-pick`) | `engine.submitRanking`, `submitPick` | unit "rejects bad rankings and picks" |
| The giftee tries to pick, or a giver tries to rank | `is-giftee` / `not-giftee` | `engine` | unit |
| A second tap after sealing | `locked`: the first answer stands | `engine` | unit |
| Actions in the wrong phase (picking in the lobby, ranking during a reveal) | `bad-phase` | `engine`, `hub` | e2e party ("pick in lobby rejected") |
| The host presses Next during a reveal or the scores | Skips ahead; the timer is replaced | `engine.advance` | e2e party |
| A human ties Tinsel | No Beat-the-Elf bonus (it needs strictly more), but the turn goes to the humans | `engine.finishPicking` | unit "only awards Beat-the-Elf to humans who strictly beat Tinsel" |
| One player is best at everything | Awards are spread: each goes to the best candidate without one | `engine.computeAwards` | unit "spreads awards so one player doesn't take them all" |

## Restarts and capacity

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| A deploy or the 8-hour instance replacement mid-game | `onShutdown` freezes clocks, snapshots every room and closes sockets with 1012; clients reconnect within ~150 ms and the new instance restores the room: same seats, same board, same sealed picks, clock resumed | `hub.shutdown`, `hub.restoreFromSnapshot` | e2e "real restart", chaos 3 |
| Restart drill | The same path for one room | `hub.drill` | e2e "restart drill", tour |
| Several players reconnect at once to a room that isn't loaded | One shared restore; nobody gets a duplicate room | `hub.getOrRestore` | |
| Tinsel was mid-decision during the restart | The room is still in the board phase; the decision runs again when someone is back | `hub.afterChange` | |
| A request arrives while the instance is shutting down | `/ws` and `POST /api/rooms` answer 503; clients retry and land on the new instance | `index.ts` | |
| A snapshot older than 2 hours | Not restored: "We couldn't find that room" | `hub.restoreFromSnapshot` | |
| 80 rooms open on the instance | The room that has gone longest with nobody connected (at least a minute) is saved to Blobs and dropped from memory to make space; it comes back if its players do. Only when every room is in use do new rooms get "The workshop is full right now" | `hub.makeSpace` | unit "puts away the idlest room when full" |
| An abandoned room | Dropped from memory after 45 minutes without sockets or activity | `hub.sweep` | |
| Nobody is playing | Hidden tabs nap, quiet rooms pause, and the front page and `/how` read from the CDN, so the instance gets no requests and Netlify stops it after 5 minutes. The next player wakes it (a cold start) | `hub.sweep`, `socket.ts`, CDN headers in `index.ts` | e2e checks the CDN headers |
| A cold start | The server starts without network calls; the first request fits Netlify's 20 s header limit | `index.ts onStart` | chaos 6 |

## Input and abuse

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| Garbage, non-JSON or unknown messages | `bad-message`; the socket stays open | `hub.onMessage` | e2e party ("garbage rejected") |
| Messages over 4 KB | Rejected | `hub.onMessage` | |
| Tap spam (more than 40 messages in 10 s) | `slow-down` | `hub.rateLimited` | |
| Someone scripts room creation | Party rooms: 10 a minute and 40 an hour per IP, then 429. Solo games: 12 per network per 10 minutes, then `slow-down`. IPv6 addresses count by /64; an address the server can't see is never limited, so only the server-wide caps apply to it. A full server puts idle rooms away instead of refusing everyone | `index.ts`, `hub.hello`, `hub.makeSpace` | unit "limits how many solo games one network starts" |
| Someone guesses room codes or host tokens | Five failed `hello`s and the socket is closed (4008); unknown codes are remembered for 30 s so guesses don't each read Blobs | `hub.handle`, `hub.getOrRestore` | unit "closes a socket after five failed hellos" |
| Restart drills, again and again | One per room every 15 s; the rest get `slow-down` | `hub.handle` | unit "allows one restart drill at a time" |
| A name that's invisible, flips the text around it, stacks accents or claims to be Tinsel | Zero-width and bidi control characters are removed, combining marks are cut to three, emoji are never split, and the elves' names are taken: a generated name instead | `names.tidyText`, `cleanName` | unit "takes out invisible, flipped and stacked characters", "keeps the elves' names for the elves" |
| The page is framed on another site to trick a tap | `frame-ancestors 'none'` and `X-Frame-Options: DENY` | `netlify.toml` | |
| A forged host token | `not-host` | `hub.hello` | e2e party |
| A forged seat token | No seat matches: a new seat in a party, "That solo game has ended" in solo | `hub.hello` | |
| Guessing wish-card links | 128-bit tokens; malformed tokens get a 404 before storage is touched | `index.ts` | |
| Peeking at picks in DevTools | Picks, rankings and Tinsel's pick are not in any message until the reveal | `engine.viewFor` | unit "hides picks and rankings until the reveal" |

## The AI

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| AI Gateway isn't active yet (before the first production deploy) or there's no key | Mode `off`: the heuristic plays. `/how` shows the mode. | `ai.configuredMode` | e2e (runs with `AI_KILL=1`) |
| The model is slow | 4 s timeout, then the heuristic | `ai.generate` | |
| Three errors in a minute | Tinsel "naps" for 10 minutes (heuristic only) | `ai.recordError` | |
| The model id is retired | Retries with the fallback model | `ai.generate` | |
| More than 60 calls a minute | Extra calls skip the AI | `ai.allowCall` | unit "keeps the per-minute limit" |
| 3,000 calls in a day (a flood of games, or a bot) | Mode `resting`: the heuristic plays until midnight UTC, and `/how` says "Done for today" | `ai.allowCall`, `ai.aiMode` | unit "stops calling for the rest of the UTC day" |
| One network's rooms make 300 calls in a day | Its rooms use the heuristic until midnight UTC; everyone else keeps the AI | `ai.allowCall` (per-network share), `Entry.net` in `hub.ts` | unit "lets one network spend only its share" |
| The model returns ids that aren't on the board, duplicates, or fewer than two | Invalid ids are dropped; under two valid ids, the heuristic is used | `engine.validateElfRanking` | unit "keeps unique ids that are on the board" |
| The model's line is rude, long or empty | Filtered and capped; a stock line is used instead | `ai.tinselRank`, `cardRead` | |
| We need to switch the AI off in a hurry | Set `AI_KILL=1` and redeploy | `ai.configuredMode` | chaos 7 |

## Storage

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| Blobs isn't configured (plain local run) | A warning, then data is kept in memory | `store.create` | |
| Strong consistency isn't available | Falls back to eventual consistency with a warning | `store.blobsKV` | |
| A Deploy Preview | Reads and writes only `deploy-preview/…` keys | `store.keys` | chaos 8 |
| A checkpoint write fails | Logged; the game carries on from memory | `hub.schedulePersist` | |
| A stats write fails | The deltas are kept and retried on the next flush | `stats.flushStats` | |

## Browsers and devices

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| `localStorage` is blocked (private mode, in-app browsers) | Storage helpers never throw and keep values in memory instead, so hosting works and a reconnect or restart drill keeps the seat; only a reload loses it | `lib/storage.ts` | |
| A saved session older than 3 hours | Ignored | `lib/storage.ts` | |
| The TV screen wants to sleep | A screen wake lock is held, and re-acquired when the tab is visible again | `socket.ts useWakeLock` | |
| Sound before any tap (autoplay rules) | Audio unlocks on the first tap or key press anywhere (so a refreshed TV still chimes), and resumes after iOS interrupts it; mute is remembered | `lib/sound.ts` | |
| Reduced motion | Animations are turned off | `styles/app.css` | |
| An unknown URL | The "Lost in the workshop" page with a 404 status | `404.html`, `App.tsx` | `curl` in TESTING |
| A narrow phone (360 px) | Layouts stack; tap targets stay at least 44 px | `styles/app.css` | tour (390 px) |

## Wish cards

| Situation | What happens | Code | Checked by |
|---|---|---|---|
| A player was never a giftee (joined late and the game ended, or was removed) | No wish card for them; everyone else gets theirs | `engine.buildWishCard` | |
| The AI is off when cards are written | The elf's line comes from the notebook instead | `heuristicCardRead` | e2e |
| The owner deletes their card | The link returns "not found" from then on | `DELETE /api/card/:token` | e2e solo |
| Someone the link was shared with tries to delete it | No delete button for them; the API answers 403 without the owner's key | `Card.tsx`, `DELETE /api/card/:token` | e2e solo |
| The owner wants to share without the link | "Save as image" makes a picture of the card with no link in it | `wishImage.ts` | browser check |
| A card link is shared in a chat app | Opens without an account; marked `noindex` | `index.ts` | |
