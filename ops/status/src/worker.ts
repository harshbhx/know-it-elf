// Know-It-Elf status: a Cloudflare Worker that checks the game from
// Cloudflare's network on a Cron Trigger, keeps three days of results in
// Workers KV, and serves a small status page, a JSON feed and an SVG badge
// on its own subdomain. It fits in Cloudflare's free plan and adds about
// 300 requests a day to the Netlify site.
//
// The front page and the docs are checked every 10 minutes; Netlify's CDN
// answers those. The game server is checked every few hours (SERVER_EVERY_HOURS,
// default 3): Netlify Server scales to zero when nobody plays, so each check
// usually wakes it, and the page shows how long the wake-up took. Checking it
// more often would keep it awake for nothing.

interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export interface Env {
  STATUS: KV;
  /** The site to check, e.g. https://elf.byharsh.cv */
  SITE: string;
  /** Hours between game-server checks. */
  SERVER_EVERY_HOURS?: string;
}

interface Result {
  ok: boolean;
  ms: number;
  status: number;
}

interface Sample {
  t: number;
  results: Partial<Record<CheckId, Result>>;
}

const CHECKS = [
  { id: "site", name: "Front page", path: "/", note: "Checked every 10 minutes." },
  { id: "docs", name: "Docs", path: "/docs/", note: "Checked every 10 minutes." },
  {
    id: "server",
    name: "Game server",
    path: "/api/health",
    note: "Checked every few hours. It sleeps when nobody plays, so this time includes waking it up.",
  },
] as const;

type CheckId = (typeof CHECKS)[number]["id"];

const KEEP = 3 * 24 * 6; // three days of 10-minute samples
const TIMEOUT_MS = 20_000; // a cold start can take a few seconds
const DAY = 24 * 3600_000;
const KEY = "samples";

async function check(site: string, path: string, server: boolean): Promise<Result> {
  const started = Date.now();
  try {
    const res = await fetch(`${site}${path}`, {
      headers: { "user-agent": "know-it-elf-status (Cloudflare Worker)" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    let ok = res.ok;
    if (server && ok) {
      const body = (await res.json().catch(() => ({}))) as { ok?: unknown };
      ok = body.ok === true;
    } else {
      await res.body?.cancel();
    }
    return { ok, ms: Date.now() - started, status: res.status };
  } catch {
    return { ok: false, ms: Date.now() - started, status: 0 };
  }
}

async function load(env: Env): Promise<Sample[]> {
  try {
    const raw = await env.STATUS.get(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as Sample[]) : [];
  } catch {
    return [];
  }
}

function lastWith(samples: Sample[], id: CheckId): Sample | undefined {
  for (let i = samples.length - 1; i >= 0; i--) if (samples[i]!.results[id]) return samples[i];
  return undefined;
}

/** One cron run: checks what's due and appends a sample. */
export async function run(env: Env, when: number): Promise<Sample> {
  const samples = await load(env);
  const everyMs = Math.max(1, Number(env.SERVER_EVERY_HOURS) || 3) * 3600_000;
  // Five minutes' slack so a late cron run doesn't push the check back a whole cycle.
  const serverDue = when - (lastWith(samples, "server")?.t ?? 0) >= everyMs - 5 * 60_000;
  const results: Sample["results"] = {};
  await Promise.all(
    CHECKS.filter((c) => c.id !== "server" || serverDue).map(async (c) => {
      results[c.id] = await check(env.SITE, c.path, c.id === "server");
    }),
  );
  const sample = { t: when, results };
  samples.push(sample);
  await env.STATUS.put(KEY, JSON.stringify(samples.slice(-KEEP)));
  return sample;
}

function summary(samples: Sample[], now: number) {
  const day = samples.filter((s) => now - s.t < DAY);
  return CHECKS.map((c) => {
    const seen = day.map((s) => s.results[c.id]).filter((r): r is Result => !!r);
    const up = seen.filter((r) => r.ok).length;
    const last = lastWith(samples, c.id);
    return {
      id: c.id,
      name: c.name,
      note: c.note,
      uptime24h: seen.length ? Math.round((up / seen.length) * 1000) / 10 : null,
      checks24h: seen.length,
      last: last ? { at: new Date(last.t).toISOString(), ...last.results[c.id]! } : null,
      // One entry per hour, oldest first: true if every check that hour was up,
      // false if any failed, null if nothing was checked.
      history: Array.from({ length: 24 }, (_, i) => {
        const from = now - (24 - i) * 3600_000;
        const hour = day
          .filter((s) => s.t >= from && s.t < from + 3600_000)
          .map((s) => s.results[c.id])
          .filter((r): r is Result => !!r);
        return hour.length ? hour.every((r) => r.ok) : null;
      }),
    };
  });
}

type Row = ReturnType<typeof summary>[number];

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

function ago(iso: string, now: number): string {
  const mins = Math.round((now - Date.parse(iso)) / 60_000);
  if (mins < 1) return "just now";
  if (mins === 1) return "a minute ago";
  if (mins < 90) return `${mins} minutes ago`;
  return `${Math.round(mins / 60)} hours ago`;
}

function page(site: string, rows: Row[], now: number): string {
  const anyDown = rows.some((r) => r.last && !r.last.ok);
  const state = anyDown ? "Something's down" : rows.some((r) => r.last) ? "Everything's up" : "Waiting for the first check";
  const sections = rows
    .map((r) => {
      const bars = r.history.map((ok) => `<i class="${ok === null ? "none" : ok ? "up" : "down"}"></i>`).join("");
      const last = r.last
        ? `${r.last.ok ? "Up" : `Down (${r.last.status || "no answer"})`}, ${r.last.ms.toLocaleString("en")} ms, ${ago(r.last.at, now)}`
        : "Not checked yet";
      const pct = r.uptime24h === null ? "–" : `${r.uptime24h}%`;
      return `<section><h2>${escape(r.name)}<span class="pct">${pct}</span></h2><p class="last">${escape(last)}</p><div class="bars" aria-hidden="true">${bars}</div><p class="note">${escape(r.note)}</p></section>`;
    })
    .join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Know-It-Elf status</title><meta name="robots" content="noindex">
<style>
:root{--ink:#222222;--muted:#6A6A6A;--line:#DDDDDD;--soft:#F7F7F7;--red:#E31C3F}
*{box-sizing:border-box}
body{margin:0;font:16px/1.5 Figtree,-apple-system,system-ui,"Helvetica Neue",sans-serif;color:var(--ink);background:#fff}
main{max-width:720px;margin:0 auto;padding:48px 24px}
h1{margin:0 0 4px;font-size:32px;line-height:1.15}
.lede{margin:0 0 24px;color:var(--muted)}
.state{display:inline-block;margin:0 0 32px;padding:8px 16px;border-radius:999px;font-weight:700;background:var(--soft);border:1px solid var(--line)}
.state.bad{color:#fff;background:var(--red);border-color:var(--red)}
section{padding:24px 0;border-top:1px solid var(--line)}
h2{display:flex;justify-content:space-between;gap:16px;margin:0;font-size:20px}
.pct{font-variant-numeric:tabular-nums}
.last{margin:4px 0 12px;color:var(--muted)}
.bars{display:flex;gap:2px;height:28px;background:var(--soft);border-radius:4px}
.bars i{flex:1;border-radius:2px}.up{background:var(--ink)}.down{background:var(--red)}.none{background:transparent}
.note{margin:8px 0 0;color:var(--muted);font-size:14px}
footer{margin-top:32px;color:var(--muted);font-size:14px}
a{color:inherit;text-underline-offset:3px}
</style></head><body><main>
<h1>Know-It-Elf status</h1>
<p class="lede">Checked from Cloudflare's network. Each bar is an hour of the last day, oldest on the left: red if a check failed in it, empty if nothing was checked.</p>
<p class="state${anyDown ? " bad" : ""}">${state}</p>
${sections}
<footer><a href="${escape(site)}">Play Know-It-Elf</a> · <a href="/api">JSON</a> · <a href="/badge.svg">Badge</a></footer>
</main></body></html>`;
}

function badge(state: "up" | "down" | "unknown"): string {
  // The design system's ink and red; its green belongs to Tinsel, the elf.
  const color = { up: "#222222", down: "#E31C3F", unknown: "#C1C1C1" }[state];
  const lw = 46;
  const vw = state.length * 7 + 14;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + vw}" height="20" role="img" aria-label="status: ${state}"><title>status: ${state}</title><rect width="${lw}" height="20" rx="3" fill="#6A6A6A"/><rect x="${lw - 3}" width="${vw + 3}" height="20" rx="3" fill="${color}"/><rect x="${lw - 3}" width="3" height="20" fill="${color}"/><g font-family="system-ui,sans-serif" font-size="11" text-anchor="middle"><text x="${lw / 2}" y="14" fill="#fff">status</text><text x="${lw + vw / 2}" y="14" fill="${state === "unknown" ? "#222222" : "#fff"}">${state}</text></g></svg>`;
}

export default {
  async scheduled(controller: { scheduledTime: number }, env: Env): Promise<void> {
    await run(env, controller.scheduledTime);
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const now = Date.now();
    const rows = summary(await load(env), now);
    const cache = { "cache-control": "public, max-age=60" };
    if (url.pathname === "/api") {
      return Response.json({ site: env.SITE, checkedFrom: "Cloudflare Workers (Cron Trigger)", checks: rows }, { headers: cache });
    }
    if (url.pathname === "/badge.svg") {
      const state = rows.some((r) => r.last && !r.last.ok) ? "down" : rows.every((r) => r.last) ? "up" : "unknown";
      return new Response(badge(state), { headers: { ...cache, "content-type": "image/svg+xml" } });
    }
    if (url.pathname !== "/") return new Response("Not found", { status: 404 });
    return new Response(page(env.SITE, rows, now), {
      headers: {
        ...cache,
        "content-type": "text/html; charset=utf-8",
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        "x-content-type-options": "nosniff",
      },
    });
  },
};
