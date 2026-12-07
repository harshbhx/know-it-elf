# Status page

A Cloudflare Worker that watches https://elf.byharsh.cv from Cloudflare's network and shows the results at https://elf-status.byharsh.cv. **It is not deployed for judging** (its server check wakes the game and spends credits); the code and tests stay here for anyone who wants it.

| Path | What |
|---|---|
| `/` | The status page: each check's uptime over 24 hours, its last result and one bar per check |
| `/api` | The same as JSON |
| `/badge.svg` | A small "status: up" badge |

## How it works

- A **Cron Trigger** runs the worker every 10 minutes. It fetches the front page and `/docs/`, which Netlify's CDN answers.
- The **game server** (`/api/health`) is checked every 3 hours (`SERVER_EVERY_HOURS`). Netlify Server scales to zero when nobody plays, so a check usually wakes it up; the page shows how long that took. Checking more often would keep the server awake for nothing.
- Results go in **Workers KV** as one JSON value holding the last three days.
- **Workers Logs** keep the worker's own lines (failed checks only); invocation logs are off, so no visit is logged. **Workers Issues** groups real failures.
- **Visitors are cheap.** Each page is kept in Cloudflare's **edge cache** (the Cache API) for a minute, one copy whatever the query string; **Workers Rate Limiting** gives one address 120 requests a minute; other paths, the favicon and other methods are answered without reading KV.
- The page and the badge allow no scripts and no other hosts (their own Content Security Policy), every response sends `nosniff`, `no-referrer` and HSTS, and the page isn't indexed.

It all fits in Cloudflare's free plan: 144 cron runs and 144 KV writes a day. It adds about 300 requests a day to the Netlify site, almost all served from the CDN.

## Deploy

The KV namespace (`know-it-elf-status`) already exists and its id is in `wrangler.toml`. From this folder:

```bash
npx wrangler@4 deploy
```

Wrangler creates the `elf-status.byharsh.cv` custom domain (DNS record and certificate) on the `byharsh.cv` zone. To check it before the first cron run, trigger one by hand:

```bash
npx wrangler@4 dev --test-scheduled
curl "http://localhost:8787/__scheduled?cron=*/10+*+*+*+*"
curl http://localhost:8787/api
```

`tests/status.test.ts` runs the worker in Node with a fake KV and a fake site, so `npm test` covers it.
