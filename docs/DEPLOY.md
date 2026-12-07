# Deploy

Know-It-Elf deploys as one Netlify project: the React app from `dist/` and the game server from `netlify/server/index.ts`. Netlify finds the server during the build; there is nothing to switch on. Production lives at **https://elf.byharsh.cv**.

## What you need

- The GitHub repo `harshbhx/know-it-elf`.
- A Netlify team on a credit-based plan (Netlify Server is in Early Access and free to use during it). Ours is the `harshbhx` team.
- DNS for `byharsh.cv` on Cloudflare.
- Node 24 for the build (set in `netlify.toml`). Netlify Server runs on the build's Node version and needs 24 or later.

## First deploy

1. **Import the repo.** In Netlify: *Add new project → Import an existing project → GitHub → harshbhx/know-it-elf*, in the `harshbhx` team. Leave the build settings empty: `netlify.toml` sets `npm run build`, `dist` and Node 24.
2. **Deploy.** The build log should show the server being bundled from `netlify/server/`.
3. **Check it.**
   ```bash
   curl https://<project>.netlify.app/api/health      # {"ok":true,...}
   curl -I https://<project>.netlify.app/nope         # 404
   ```
   Open `/how`: **store** should say `blobs`.
4. **AI Gateway** turns on for a project after its first production deploy. If `/how` shows the AI as `off`, trigger one more deploy (*Deploys → Trigger deploy → Deploy project*); the second deploy gets the Gateway variables. Tinsel works without it (heuristic), so this never blocks the game.

## Custom domain: elf.byharsh.cv

1. In Netlify: *Domain management → Add a domain → Add a domain you already own* → `elf.byharsh.cv`. Netlify shows the target, `<project>.netlify.app`.
2. In Cloudflare, zone `byharsh.cv`: *DNS → Add record*.

   | Type | Name | Target | Proxy status |
   |---|---|---|---|
   | CNAME | `elf` | `<project>.netlify.app` | **DNS only** (grey cloud) |

   Keep it DNS only. Netlify issues the certificate and serves the site from its own edge; proxying through Cloudflare as well adds a second CDN in front of the WebSocket and can block certificate renewal.
3. Back in Netlify, wait for *Domain verified*, then *HTTPS → Verify DNS configuration*. The Let's Encrypt certificate usually arrives within minutes.
4. Set `elf.byharsh.cv` as the **primary domain**, so `<project>.netlify.app` redirects to it.

## Status page (optional, not deployed)

A Cloudflare Worker in [`ops/status`](../ops/status/README.md) can check the site from Cloudflare's network and serve a status page, a JSON feed and a badge at elf-status.byharsh.cv. We chose not to deploy it for judging: its check of `/api/health` runs every 3 hours and wakes the game server, which spends credits, and a failed first check would show "down" for hours after a fix. If you want it anyway, its KV namespace already exists; deploy it with Wrangler, logged in to the Cloudflare account that holds `byharsh.cv`:

```bash
cd ops/status
npx wrangler@4 deploy
```

Wrangler adds the `elf-status` custom domain (DNS record and certificate) itself, and the rate limiter needs no setup beyond its `[[ratelimits]]` block. Netlify never builds `ops/`.

## Environment variables

None are required in production. These exist for emergencies and experiments:

| Variable | Default | What it does |
|---|---|---|
| `AI_KILL` | unset | `1` turns the AI off; Tinsel uses the heuristic |
| `TINSEL_MODEL` | `gemini-3.5-flash-lite` | The model Tinsel asks first |
| `TINSEL_FALLBACK_MODEL` | `gemini-3.1-flash-lite` | Used if the first model isn't found |
| `TINSEL_TIMEOUT_MS` | `4000` | Per-call AI timeout |
| `TINSEL_DAILY_CALLS` | `3000` | AI calls per UTC day; past it, Tinsel uses the heuristic until midnight UTC. `0` turns the AI off without a redeploy of the code |
| `TINSEL_NETWORK_DAILY_CALLS` | `300` | AI calls per UTC day for the rooms one network opened |

> [!CAUTION]
> **Never set `GEMINI_API_KEY` on Netlify.** AI Gateway only injects its own `GEMINI_API_KEY` and `GOOGLE_GEMINI_BASE_URL` when they aren't already set, so a key of your own would silently replace the Gateway. For local development use `KIE_GEMINI_KEY` instead, which the code reads separately.

Changing an environment variable only takes effect after a new deploy.

## Deploy Previews

Every pull request gets a Deploy Preview with **its own server**. Its Blob keys start with `deploy-preview/`, so it never touches production's rooms, wish cards or stats. Run the [chaos checks](TESTING.md#chaos-checks-on-a-deploy-preview) there before merging anything big.

## Credits

On the Free plan each production deploy costs credits (15 at the time of writing), so batch changes: merge a few PRs, then let one production deploy go out. Netlify Server itself is free during Early Access, but every request it handles counts towards the web requests meter, and AI Gateway calls are billed in credits (Tinsel makes at most two short calls per turn and caps itself at 60 a minute and 3,000 a day).

What keeps the bill down without anyone remembering to:

- **Skipped builds.** `netlify.toml` runs `scripts/netlify-ignore.sh` before each build. It skips the build when the commits since the last one only touch `.github/`, `tests/`, `scripts/browser/`, `scripts/e2e.ts`, `ops/` or `SECURITY.md`, and builds whenever it can't tell. If you add a folder the site isn't built from, add it there; never add one the build reads.
- **A server that sleeps.** One small instance at most (`config` in `netlify/server/index.ts`), CDN-cached reads, paused quiet rooms and napping tabs let Netlify stop the instance when nobody is playing. [ARCHITECTURE.md](ARCHITECTURE.md#what-it-costs-to-run) has the details.

## During judging

- **Lock deploys** after the final production deploy (*Deploys → Lock to stop auto publishing*), so a stray push can't change the site while judges play.
- **Rollback**: *Deploys* → pick an earlier deploy → *Publish deploy*. Rooms survive it like any restart.
- **Logs**: *Logs → Server* shows `[server]`, `[hub]`, `[ai]` and `[store]` lines: restarts, restored rooms, AI naps, Blobs fallbacks.
- **Kill switch**: if the AI misbehaves, set `AI_KILL=1` and redeploy.

## Local development

```bash
npm install
npm run dev
```

`scripts/dev-server.ts` runs the real server entry with the same routes, WebSocket upgrades and lifecycle hooks, on Node 22 or newer, with no Netlify account. You can also use the Netlify CLI (version 27.17.0 or later, on Node 24): `netlify dev` runs the server alongside Vite and gives it real Blobs once the folder is linked to the project.

## Deleting everyone's data (31 January 2027)

The privacy note promises that everything is deleted on 31 January 2027. With the Netlify CLI, linked to the project:

```bash
for key in $(netlify blobs:list know-it-elf --json | jq -r '.[].key'); do
  netlify blobs:delete know-it-elf "$key"
done
```

Or delete the project's Blobs store from the Netlify UI, or the project itself. Then update the privacy note.
