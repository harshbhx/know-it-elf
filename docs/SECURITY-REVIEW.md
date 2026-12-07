# Security review

Before submitting, we attacked the game on purpose (red team), then fixed everything that got through and added a test for each fix (blue team). This page is the record: what was tried, what happened, and what changed.

Date: 6 December 2026. Scope: the game server (WebSocket protocol, HTTP API, limits), what players type (names and lines), wish cards, the pages themselves (headers, Content Security Policy) and accessibility. A second round the same evening covered the cost and monitoring update: the sleeping server, the CDN-cached routes, the AI's daily cap, skipped builds, the status page and CI.

## Contents

- [How we attacked it](#how-we-attacked-it)
- [What got through, and the fixes](#what-got-through-and-the-fixes)
- [Accessibility findings](#accessibility-findings)
- [Round 2: the cost and monitoring update](#round-2-the-cost-and-monitoring-update)
- [What held](#what-held)
- [Accepted risks](#accepted-risks)
- [Running the checks again](#running-the-checks-again)
- [Keeping watch](#keeping-watch)

## How we attacked it

- A probe script against a local server: malformed and oversized messages, binary frames, `__proto__` keys, a host token guessed on one socket, thirty room codes guessed on one socket, ninety solo games started from one address, and sockets opened until the server said no.
- Names and lines built to cause trouble: zero-width spaces only, a right-to-left override, a "Zalgo" stack of accents, half an emoji, a family emoji cut in the middle, blocked words split by zero-width spaces, and the elves' own names.
- The wish-card API without being the owner.
- The pages under a strict Content Security Policy, played end to end (a solo game, the confetti worker, the wish-card picture, the TV's QR code and the docs search).
- An [axe](https://github.com/dequelabs/axe-core) scan of the front page, `/how`, `/join`, `/solo`, a board, a reveal, the 404 page and the docs.

## What got through, and the fixes

| # | What we tried | What happened | Severity | Fix | Test |
|---|---|---|---|---|---|
| 1 | Start solo games in a loop from one laptop | 69 rooms in a few seconds filled the server (80 rooms). Every new party and solo game then got "The workshop is full" for up to 45 minutes. | High | Solo games are limited to 12 per network per 10 minutes. Party rooms to 10 a minute and 40 an hour. When the server is full, the room that has gone longest with nobody connected (at least a minute) is saved to Blobs and dropped from memory, as on a restart, and restored if its players come back. | unit: "limits how many solo games one network starts", "puts away the idlest room when full, and brings it back when its player returns" |
| 2 | Open sockets in a loop from one address | One address held all 150 sockets; nobody else could connect. | High | 24 sockets per network (a party on one Wi-Fi needs about ten); the 25th gets a 429. A network is an IPv4 address or an IPv6 /64, so one phone can't rotate through its IPv6 addresses to get around it. | unit: "caps the sockets one network can hold"; e2e: "one network can hold 24 sockets" |
| 3 | Delete a wish card with only its link | Anyone the link was shared with could delete it. | Medium | Each card has an owner key, sent only to the player's own socket and kept on their device. The server stores its hash; `DELETE` needs the key (403 without it), and the delete button only shows on the owner's device. | e2e: owner-only delete; unit: "sends each wish card's delete key only to its owner" |
| 4 | A name made of zero-width spaces | Accepted: a player with an invisible name. | Medium | Invisible format characters are removed; a name with no letters, numbers or emoji gets a generated one. | unit: "takes out invisible, flipped and stacked characters" |
| 5 | A name with a right-to-left override | Accepted: it would flip the text around it on the TV's lists. | Medium | Bidi controls are removed. | same |
| 6 | Calling yourself "Tinsel" or "Nani" | Accepted: a player could pass for the AI elf on the scoreboard. A generated name could also end in "Tinsel". | Medium | The elves' names (in any case, with look-alike digits) are taken; "Tinsel" is out of the generated-name words. | unit: "keeps the elves' names for the elves" |
| 7 | A stack of combining accents | Accepted: tall text spilling over the lines around it. | Low | Runs of combining marks are cut to three. | unit |
| 8 | Half an emoji, or a long emoji cut at 14 | A broken character, or a family emoji split mid-sequence. | Low | Lone surrogate halves are removed, and names are cut by what people see as characters, never inside an emoji. | unit |
| 9 | Thirty wrong room codes on one socket | All answered, each one a Blobs read, and the socket stayed open. | Low | Five failed `hello`s close the socket (4008), and unknown codes are remembered for 30 s. A real client stops at its first failed `hello`. | unit: "closes a socket after five failed hellos" |
| 10 | Restart drills in a loop | Every drill writes a snapshot and reconnects the room. | Low | One drill per room every 15 s (`slow-down`). | unit: "allows one restart drill at a time" |
| 11 | Read `/api/stats` | It included the AI's last error message. | Low | Only counts and latency are public; errors stay in the logs. | unit: "doesn't put the AI's error text in the public stats" |
| 12 | Frame the site on another page | Nothing stopped it, so the hold-to-delete button could be clickjacked. | Low | `frame-ancestors 'none'` and `X-Frame-Options: DENY`. | CSP check |
| 13 | Load the pages under a strict CSP | Nothing was in place. Once it was, the small font files Vite inlines as `data:` URLs were blocked. | Hardening | A Content Security Policy: scripts, styles, fonts, photos and sockets from this site only, `data:` fonts and images, `blob:` workers (the confetti) and downloads (the wish-card picture), no plugins, no framing. Played end to end with no violations. | CSP check |

## Accessibility findings

| What axe found | Fix |
|---|---|
| Gift tiles in the deck browser said `role="listitem"` inside a real `<li>` (16 on the front page) | Tiles are list items only on boards that are lists; elsewhere they're labelled groups. |
| Gift buttons' names didn't include the gift's kind, which is written on the tile (WCAG 2.5.3, label in name) | The name is now what's written on the tile (letter, name, kind), then the state ("ranked 1st, picked by Riya"). The marks and avatars are shown, not read. |
| Gifts nobody ranked faded to 40 % after the reveal, text included (contrast 2.4:1) | Only the photo fades; the name turns muted grey (5.4:1). |
| The hash on the "Tinsel guesses too" photo was white on a light green (4.1:1) | It sits on Tinsel's deep green now. |
| The whole reveal was a live region, so screen readers heard every tile change | Only the list of marks is live. |
| Docs: the search box had `aria-expanded` without a combobox role | It's a combobox with `aria-activedescendant` for the highlighted result. |
| Docs: the logo link's label didn't match its text, and a table had empty headers | The link is named by its text; the README's table has headers. |

## Round 2: the cost and monitoring update

The update that lets the server sleep (paused rooms, napping tabs, CDN-cached reads, the AI's daily cap, skipped builds) and adds the status page and CI checks was attacked the same way: by reading each new path for a way to wake the server, spend money or take something down, then trying it.

| # | What we tried | What happened | Severity | Fix | Test |
|---|---|---|---|---|---|
| 14 | Start solo games from one network all day, within the solo-game limit | About 1,700 games a day are allowed per network, at about three AI calls each: one bot could spend the whole day's 3,000 calls, and Tinsel would fall back to the heuristic for everyone until midnight UTC. | Medium | Each network gets a share of the day's calls (300 by default, `TINSEL_NETWORK_DAILY_CALLS`), counted for the rooms it opened. Past its share, its rooms use the heuristic; everyone else keeps the AI. | unit: "lets one network spend only its share of the day's calls" |
| 15 | Hit the status page's 404s, favicon and other methods in a loop | Every request read Workers KV before looking at the path, and nothing was cached or limited, so a flood could use up the free plan's daily KV reads and take the status page down. | Medium | The worker answers unknown paths, `/favicon.ico` and non-GET methods without reading KV; keeps each page in Cloudflare's edge cache for a minute (one copy whatever the query string); and limits one address to 120 requests a minute with Workers Rate Limiting. | unit: "answers other paths, the favicon and other methods without reading KV", "rate-limits one address" |
| 16 | Read what the status page logs | Workers Logs stored an invocation log for every visit (its URL and request details) for days, which the privacy note didn't mention. | Low | Invocation logs are off; the worker only logs failed checks, which hold nothing about visitors. Workers Issues groups real failures. | config (`ops/status/wrangler.toml`) |
| 17 | Add a random query string to `/api/stats` and `/api/gifts` | Each new query string missed the CDN's copy and reached the server, so the cached routes could still be used to keep it awake. | Low | `Netlify-Vary: query=v` keys both routes on a parameter the app never sends, so every query string is answered from the same copy. | e2e checks the header |
| 18 | Fetch the status badge directly | The SVG was served without a Content Security Policy or `nosniff`. Ours has no scripts, but an SVG is a document. | Low | Every status-page response sends `nosniff`, `no-referrer` and HSTS; the page and the badge also send a CSP that allows no active content. | unit: "rate-limits one address, and sends its safety headers everywhere" |
| 19 | Open the game in a background tab and never look at it | The tab never fired `visibilitychange`, so it never napped and kept a socket open until the room paused 20 minutes later. | Low | A tab that starts hidden starts its nap timer at once. | by hand |
| 20 | Change the CI install | `pip install playwright` took whatever version was newest. | Hardening | Pinned to the version the checks were written against. | CI |

What held in round 2:

- **Pausing can't be gamed.** Only real moves count as activity (pings don't), resuming re-binds the seat and counts as activity, so a resumed room isn't paused again a minute later, and nobody can pause another room.
- **Skipped builds fail safe.** The ignore script builds whenever it can't compare commits, and only skips paths the build never reads.
- **The CI workflows** use no untrusted input in `run:` steps, run pull requests with a read-only token and no secrets, and CodeQL's `actions` analysis found nothing.
- **Dependencies:** `npm audit` finds nothing in what ships. The one advisory is in a dev-only tool (the design linter's `zod`, a memory-exhaustion bug on oversized input), which only ever reads our own `DESIGN.md`.

## What held

- Malformed JSON, unknown message types, `__proto__` keys, binary frames and messages over 4 KB: rejected with `bad-message` or `no-room`, no crash.
- A forged host token or seat token: refused.
- Peeking at picks: no message carries anyone's pick, the giftee's ranking or Tinsel's pick and salt before the reveal (unit test).
- Blocked words split with zero-width spaces, symbols or look-alike digits: still blocked.
- The AI: every call has a timeout, a per-minute cap and a breaker, and its text goes through the same word filter before anyone sees it. Ranking ids it returns must be on the board.
- Guessing wish-card links: 128-bit tokens, and malformed ones never touch storage.

## Accepted risks

- **A removed player can join again** as a new seat if they still have the code. The host can remove them again. Locking the room would also lock out late joiners, which parties rely on.
- **Limits are per instance and per network.** Netlify Server on the Free plan runs one instance, so they hold; someone with many addresses could still fill the server, and a very large party behind one address could in theory reach the socket limit (24). If the server can't see a client's address at all, it doesn't limit that client (only the server-wide caps apply), so a missing address can never lock everyone out together.
- **A player's line can nudge Tinsel's one-line read.** The line and the read both go through the word filter, and the line is already on the TV for everyone to see, so this adds nothing a player couldn't write themselves.
- **Anyone can keep the server awake** by requesting an uncached route (`/api/health`) every few minutes. It costs them as much as it costs us, the server-wide limits still apply, and compute is free during Netlify Server's Early Access.
- **The AI's limits are per instance and reset on a restart**, so a restart in the middle of a bad day gives the day's calls back. One instance and a 300-call share per network keep that small.
- **The owner key lives on the device that played.** Clearing site data there means the card can no longer be deleted early; it is still deleted on 31 January 2027.

## Running the checks again

```bash
npm test        # includes tests/hub.test.ts (the defences) and the name rules
npm run e2e     # owner-only delete and the per-network socket limit, over real sockets
```

CI runs the CSP play-through and the axe scan in Chromium on every push and pull request (the `browser` job), so a change that breaks either fails the build. To run them by hand, see [TESTING.md](TESTING.md#security-and-accessibility-checks).

## Keeping watch

- **CodeQL** (GitHub code scanning, `security-extended` queries) reads the TypeScript and the workflow files on every push, every pull request and once a week. Findings appear under *Security → Code scanning*. Its first scan found six things in shipped code, all fixed: room-code letters drawn with a slight bias, the seal animation writing into an array by an index from its text, and in the docs build a one-pass tag stripper, entities decoded in the wrong order and a `startsWith` check on links. Nine more were in the end-to-end test script, which only talks to the local server it starts, and were dismissed as test code.
- **Secret scanning with push protection** stops a pushed key or token before it lands in the public repo.
- **Private vulnerability reporting** is on: [SECURITY.md](../SECURITY.md) asks people to report through *Security → Report a vulnerability*, not a public issue.
- **`main` is protected** by a ruleset: no force-pushes and no deleting it, for anyone but the repository's admin.
- **HSTS**: the site sends `Strict-Transport-Security` for a year, so a browser that has visited once never tries plain HTTP.
- **The status page** (`ops/status`, written and tested but not deployed) would check the site from Cloudflare's network, so an outage shows up even when nobody is playing.
