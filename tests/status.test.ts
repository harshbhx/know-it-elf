// The status worker (ops/status), run in Node with a fake KV and a fake site.
import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { run, type Env } from "../ops/status/src/worker.ts";

function fakeEnv(): Env & { store: Map<string, string>; reads: number } {
  const store = new Map<string, string>();
  const env = {
    store,
    reads: 0,
    SITE: "https://elf.example",
    STATUS: {
      get: async (key: string) => {
        env.reads += 1;
        return store.get(key) ?? null;
      },
      put: async (key: string, value: string) => void store.set(key, value),
    },
  };
  return env;
}

/** A site where each path answers with the given status (and the health body). */
function fakeSite(answers: Record<string, number | "throw">, health: unknown = { ok: true }) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const path = new URL(input).pathname;
      calls.push(path);
      const status = answers[path] ?? 200;
      if (status === "throw") throw new TypeError("network down");
      if (path === "/api/health") return Response.json(health, { status });
      return new Response("<!doctype html>", { status });
    }),
  );
  return calls;
}

const page = (env: Env, path: string) => worker.fetch(new Request(`https://status.example${path}`), env);

afterEach(() => vi.unstubAllGlobals());

describe("status worker", () => {
  const min = 60_000;
  const t0 = Date.now() - 4 * 3600_000 + 15 * min; // well inside the hour four hours ago

  it("checks the server on its first run, then only every few hours", async () => {
    const env = fakeEnv();
    const calls = fakeSite({});
    await run(env, t0);
    expect(calls.sort()).toEqual(["/", "/api/health", "/docs/"]);

    calls.length = 0;
    await run(env, t0 + 10 * min);
    expect(calls.sort()).toEqual(["/", "/docs/"]);

    calls.length = 0;
    await run(env, t0 + 3 * 60 * min - 2 * min); // a late cron run still counts
    expect(calls).toContain("/api/health");
  });

  it("reports a 200 with a bad body, a 500 and no answer as down", async () => {
    const env = fakeEnv();
    fakeSite({ "/": 500, "/docs/": "throw" }, { ok: false });
    const sample = await run(env, t0);
    expect(sample.results.site).toMatchObject({ ok: false, status: 500 });
    expect(sample.results.docs).toMatchObject({ ok: false, status: 0 });
    expect(sample.results.server).toMatchObject({ ok: false, status: 200 });
  });

  it("serves the page, the JSON and the badge from what it saw", async () => {
    const env = fakeEnv();
    fakeSite({});
    await run(env, t0);
    await run(env, t0 + 10 * min);

    const json = (await (await page(env, "/api")).json()) as {
      checks: { id: string; uptime24h: number; checks24h: number; history: (boolean | null)[] }[];
    };
    const byId = Object.fromEntries(json.checks.map((c) => [c.id, c]));
    expect(byId.site).toMatchObject({ uptime24h: 100, checks24h: 2 });
    expect(byId.server).toMatchObject({ uptime24h: 100, checks24h: 1 });
    // Hourly bars: both runs fall in the same hour, four hours ago.
    expect(byId.site!.history).toHaveLength(24);
    expect(byId.site!.history.filter((h) => h !== null)).toEqual([true]);
    expect(byId.site!.history.indexOf(true)).toBe(20);

    let badge = await page(env, "/badge.svg");
    expect(badge.headers.get("content-type")).toBe("image/svg+xml");
    expect(await badge.text()).toContain("status: up");

    fakeSite({ "/": 503 });
    await run(env, t0 + 20 * min);
    badge = await page(env, "/badge.svg");
    expect(await badge.text()).toContain("status: down");
    const after = (await (await page(env, "/api")).json()) as typeof json;
    expect(after.checks[0]!.history.filter((h) => h !== null)).toEqual([false]); // one failure reddens the hour

    const html = await page(env, "/");
    expect(html.headers.get("content-security-policy")).toContain("default-src 'none'");
    const text = await html.text();
    expect(text).toContain("Something's down");
    expect(text).toContain("Down (503)");
    expect(text).not.toContain("<script");

    expect((await page(env, "/elsewhere")).status).toBe(404);
  });

  it("keeps three days of samples and survives a broken KV value", async () => {
    const env = fakeEnv();
    fakeSite({});
    env.store.set("samples", "not json");
    await run(env, t0);
    expect(JSON.parse(env.store.get("samples")!)).toHaveLength(1);

    const old = Array.from({ length: 500 }, (_, i) => ({ t: t0 - (500 - i) * 10 * min, results: {} }));
    env.store.set("samples", JSON.stringify(old));
    await run(env, t0);
    expect(JSON.parse(env.store.get("samples")!)).toHaveLength(3 * 24 * 6);
  });

  it("answers other paths, the favicon and other methods without reading KV", async () => {
    const env = fakeEnv();
    expect((await page(env, "/wp-login.php")).status).toBe(404);
    expect((await page(env, "/favicon.ico")).status).toBe(204);
    const post = await worker.fetch(new Request("https://status.example/", { method: "POST" }), env);
    expect(post.status).toBe(405);
    expect(env.reads).toBe(0);
    expect((await page(env, "/api")).status).toBe(200);
    expect(env.reads).toBe(1);
  });

  it("rate-limits one address, and sends its safety headers everywhere", async () => {
    const env = fakeEnv();
    const seen: string[] = [];
    env.LIMITER = { limit: async ({ key }) => (seen.push(key), { success: seen.length <= 2 }) };
    const ask = () => worker.fetch(new Request("https://status.example/badge.svg", { headers: { "cf-connecting-ip": "203.0.113.9" } }), env);
    const ok = await ask();
    expect(ok.status).toBe(200);
    expect(ok.headers.get("x-content-type-options")).toBe("nosniff");
    expect(ok.headers.get("content-security-policy")).toContain("default-src 'none'");
    await ask();
    const limited = await ask();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    expect(seen).toEqual(["203.0.113.9", "203.0.113.9", "203.0.113.9"]);
    expect(env.reads).toBe(2);
  });

  it("says unknown until every check has run once", async () => {
    const env = fakeEnv();
    const badge = await (await page(env, "/badge.svg")).text();
    expect(badge).toContain("status: unknown");
    const html = await (await page(env, "/")).text();
    expect(html).toContain("Waiting for the first check");
    expect(html).toContain("Not checked yet");
  });
});
