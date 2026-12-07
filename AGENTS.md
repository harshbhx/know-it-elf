# AGENTS.md

Rules for anyone (people and coding agents) working in this repo. Read this first and follow it throughout.

## What this is

Know-It-Elf, a holiday party game on Netlify Server. Friends and an AI elf (Tinsel) guess which gift a player wants; the reveal is scored; everyone gets a wish card. Entry for Netlify Unwrapped 2026, Week 1, Gifting. Live at https://elf.byharsh.cv.

## Commands

```bash
npm install
npm run dev          # Vite :5173 + local Netlify Server stand-in :8788
npm test             # unit tests (must pass)
npm run e2e          # end-to-end over WebSockets, including a real restart (must pass)
npm run typecheck
npm run build        # typecheck, then build the app (dist/) and the docs site (dist/docs/)
npx tsx scripts/gen-icons.ts   # after changing icons in data/deck.json
npm run tokens       # after changing DESIGN.md's front matter or its yaml tokens blocks
npm run lint:design  # check DESIGN.md
npm run docs         # rebuild the docs site into dist/docs
npx tsx scripts/brand.ts                     # after changing the logo: rewrites public/favicon.svg
python3 scripts/browser/brand_assets.py      # then the touch icon and og.png, from the running site
```

Before any commit: `npm run typecheck && npm test && npm run e2e && npm run tokens -- --check`.

## Design system

`DESIGN.md` is the source of truth for color, type, spacing, radius, motion, photography and icons. It follows Airbnb's system (from getdesign.md): a white canvas, ink type, photo-first gift cards, one shadow. Use the generated tokens (`var(--color-primary)`, `var(--spacing-4)`, `var(--radius-md)`), never new hex or px values; ask for UI icons by meaning (`<Icon name="copy" />`), not by importing Lucide in a screen. One red primary button per view. Tinsel green (`--color-tinsel`) is only for Tinsel.

## Git rules (the owner's, not optional)

- Every commit's **author and committer** is `Harsh Bhanushali <bhanushaliharsh434@gmail.com>`, never a bot or an agent identity.
- Commits are unsigned unless Harsh's own key is set up on the machine. Never sign with an agent's key.
- No `Co-Authored-By`, "Generated with", session links or any AI attribution in commits, PRs, issues or comments. Check after every push.
- Logical commits: one self-contained change each (a feature, a fix, docs), related files together. Not one file per commit.
- Bigger work: issue → branch → PR → green CI → merge → delete the branch. Never leave a PR open. Small single fixes go straight to `main`.
- No Dependabot. Keep the repo public.

## Invariants (break one and the game breaks)

1. **No catch-all redirect.** Never add `/* /index.html 200` to `netlify.toml`. Rewrites run before Netlify Server and it would swallow `/ws` and `/api/*`. Client routes are listed one by one.
2. **The server only claims `/api/*` and `/ws`** (`config.path` in `netlify/server/index.ts`). Static files always win over the server.
3. **Never leak secrets in views.** `engine.viewFor()` decides what each connection sees. Picks, the giftee's ranking, Tinsel's pick and salt are only sent once the turn is revealed. There's a test for this.
4. **The engine stays pure.** `shared/engine.ts` has no I/O, no timers and no `Date.now()`: time comes in as `now`. Sockets, timers, Blobs and the AI live in `netlify/server/hub.ts`.
5. **The AI is optional.** Every AI call has a timeout and a fallback (`heuristicDecision`, `heuristicCardRead`). The game must work with `AI_KILL=1`.
6. **Blob keys go through `keys.*`** in `netlify/server/store.ts` so they carry the deploy-context prefix. Site-wide Blobs are shared by every deploy.
7. **Restarts:** anything that must survive a restart belongs in `RoomState` (it is snapshotted). Timers are stored as remaining time and paused across restarts.
8. **The deck is brand-free and family-safe:** no brands, alcohol, tobacco, weapons, diet or medical products, adult or religious items, and no meat. `tests/deck.test.ts` enforces names, icons and board coverage.
9. **Docs are single-sourced.** The docs site is built from `README.md`, `DESIGN.md`, `AGENTS.md` and `docs/*.md`. Edit the Markdown, never `dist/docs`. After changing a Mermaid diagram, run `python3 scripts/browser/render_diagrams.py` and commit the SVG.
10. **UI copy is English** (a rule of the hackathon), plain and friendly. No trademarks (no "Jackbox", no "GiftTRAP" as a name; credits live on /how).
11. **Accessibility:** ranks are numerals and shapes, not colour alone; animations respect `prefers-reduced-motion`; tap targets are at least 44 px. A gift tile's name is what it shows, then its state: pass the state as `note`, never a whole `label`. `python3 scripts/browser/a11y_scan.py` must stay clean.
12. **Everything comes from this site.** The Content Security Policy in `netlify.toml` allows no inline scripts and no other hosts. Self-host fonts and photos; check new pages with `python3 scripts/browser/security_check.py`.
13. **Typed text goes through `tidyText`** (`shared/names.ts`) before it's stored or shown: names and lines can carry invisible, flipped or stacked characters.
14. **Secrets stay with their owner.** Seat tokens, the host token and wish-card keys go only to the socket they belong to, and the server keeps only their hashes. `viewFor()` has tests for this.
15. **One network can't fill the server.** Keep the per-IP limits in `hub.LIMITS` and `index.ts` when adding a way to open rooms or sockets.
16. **Let the server sleep.** One instance (`scale: { max: 1 }`), because rooms live in memory. Don't add anything that keeps it awake when nobody plays: no keep-alive pings, no polling from hidden tabs, no timers that fetch. Read-only routes that anyone can see go through the CDN (`Netlify-CDN-Cache-Control`); per-player data never does. AI calls stay behind `allowCall` (60 a minute, `TINSEL_DAILY_CALLS` a day, `TINSEL_NETWORK_DAILY_CALLS` per network), with the room's `net` passed along.
17. **Skipped builds must be safe.** `scripts/netlify-ignore.sh` skips production deploys (15 credits each) for paths the site isn't built from. Add a path there only if the build never reads it; when unsure, leave it out.

## Where things are

| Path | What |
|---|---|
| `data/deck.json` | The 100 gifts, budget tiers, solo boards and Nani's ranking |
| `shared/engine.ts` | Rooms, turns, scoring, awards, wish cards, snapshots, views |
| `shared/elves.ts` | Tinsel's heuristic, the notebook, Sprig, Holly, the handicap, archetypes |
| `shared/names.ts` | Generated names and the name/line filter |
| `netlify/server/index.ts` | Hono routes, WebSocket upgrade, lifecycle hooks, `config` |
| `netlify/server/hub.ts` | Rooms in memory, sockets, timers, elf decisions, snapshots, drill, shutdown |
| `netlify/server/ai.ts` | Gemini through AI Gateway, timeout, breaker, kill switch |
| `netlify/server/store.ts` | Blobs (with memory and file fallbacks) and keys |
| `netlify/server/gifts.ts` | What giftees want: per-gift tallies from every reveal, `/api/gifts` |
| `netlify/server/limits.ts` | Per-IP rate limits and counters |
| `scripts/dev-server.ts` | Local Netlify Server stand-in |
| `scripts/e2e.ts` | End-to-end checks |
| `src/` | The React app |
| `src/components/ui.tsx` | The light shared pieces: shell, gift tiles, catalog pages (in the first download) |
| `src/components/game.tsx` | Boards, the reveal, scores: loaded only by game screens |
| `src/components/Marks.tsx` | The marks on a gift photo: rank badges, coal, player avatars, Tinsel's seal and hat |
| `src/lib/photos.ts` | Gift and scene photo URLs; `photos.generated.ts` holds each photo's tone |
| `src/lib/wishImage.ts` | Draws a wish card as a 1080×1920 picture |
| `src/lib/haptics.ts` | Phone buzzes, muted with the sound |
| `data/photos.json` | Every photo's source, creator and licence (shown on /how#photos) |
| `public/gifts/` | The 100 gift photos, square WebP at 480 and 960 px |
| `src/components/bits/` | React Bits components, with their licence. Keep the header comments and `LICENSE.md` |
| `docs/` | Game design, architecture, decisions, edge cases, testing, deploy, privacy, submission |
| `DESIGN.md` | The design system; tokens are generated from its front matter |
| `docs-site/` | Builds the docs site (`dist/docs`) from the Markdown |
| `scripts/browser/` | Browser tours, the CSP and axe checks, and the Mermaid diagram renderer (Python + Playwright); CI's `browser` job runs them |
| `scripts/netlify-ignore.sh` | Netlify's `ignore` command: skips builds that can't change the site |
| `ops/status/` | An optional status page: a Cloudflare Worker with a Cron Trigger and KV, deployed with Wrangler, never built by Netlify. Not deployed for judging |
| `.github/` | CI (`ci.yml`), CodeQL (`codeql.yml`), issue forms and the pull request template |
| `SECURITY.md` | How to report a security problem privately |

## Adding gifts

Edit `data/deck.json` (ids are `p`, `e`, `t`, `c`, `v`, `w`, `s` + number by kind), use an icon name from Lucide (https://lucide.dev/icons) as the fallback, run `npx tsx scripts/gen-icons.ts`, then `npm test`. Every kind needs at least 2 items per tier and region (4 for practical).

Every gift also needs a photo: an openly licensed one (CC0 or CC BY/BY-SA, no NC or ND), with no brand names or logos in view. Crop it square around the gift, save `public/gifts/<id>-480.webp` and `-960.webp`, add its credit and average colour to `data/photos.json`, and its tone to `src/lib/photos.generated.ts`. A gift without a photo falls back to its icon.
