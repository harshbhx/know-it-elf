// Know-It-Elf's game server, running on Netlify Server.
//
// One long-lived Node process holds every room in memory, runs the
// authoritative timers and syncs the TV and phones over WebSockets. Lifecycle
// hooks snapshot live rooms to Netlify Blobs on shutdown, so a deploy or the
// 8-hour instance replacement doesn't end anyone's game.
import { Hono } from "hono";
import { onHealthCheck, onShutdown, onStart, upgradeWebSocket, type Config } from "@netlify/server";
import { DECK_VERSION, bandLabel, currencyForCountry } from "../../shared/deck.ts";
import type { WishCard } from "../../shared/types.ts";
import { aiMode } from "./ai.ts";
import * as hub from "./hub.ts";
import { INSTANCE_ID, STARTED_AT, maybeContext, deployPrefix } from "./runtime.ts";
import { flushStats } from "./stats.ts";
import { flushGifts, mostWanted } from "./gifts.ts";
import { RateLimit, networkKey } from "./limits.ts";
import { sha256 } from "./runtime.ts";
import { keys, kv } from "./store.ts";

const app = new Hono();

function clientMeta(req: Request): { ip: string; country?: string } {
  const ctx = maybeContext();
  deployPrefix(); // remember the deploy context for code that runs outside requests
  return {
    ip: ctx?.ip ?? req.headers.get("x-nf-client-connection-ip") ?? "unknown",
    country: ctx?.geo?.country?.code ?? req.headers.get("x-country") ?? undefined,
  };
}

// Per-IP limits for creating party rooms: a few a minute, and not too many an hour.
const roomsPerMinute = new RateLimit(10, 60_000);
const roomsPerHour = new RateLimit(40, 60 * 60_000);

app.get("/api/health", (c) =>
  c.json({ ok: true, instance: INSTANCE_ID, uptimeMs: Date.now() - STARTED_AT, shuttingDown: hub.isShuttingDown() }),
);

app.get("/api/boot", (c) => {
  const { country } = clientMeta(c.req.raw);
  const { currency, region } = currencyForCountry(country);
  return c.json(
    { currency, region, tier: 2, bandLabel: bandLabel(currency, 2), country: country ?? null, ai: aiMode(), deckVersion: DECK_VERSION },
    200,
    { "Cache-Control": "no-store" },
  );
});

app.post("/api/rooms", async (c) => {
  const meta = clientMeta(c.req.raw);
  if (hub.isShuttingDown()) return c.json({ error: "restarting", message: "The elves are moving the workshop. Try again in a few seconds." }, 503);
  const net = networkKey(meta.ip);
  if (net && (!roomsPerMinute.hit(net) || !roomsPerHour.hit(net))) {
    return c.json({ error: "slow-down", message: "That's a lot of parties. Try again in a minute." }, 429);
  }
  try {
    return c.json(await hub.createPartyRoom(meta.country, net), 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return c.json({ error: "busy", message: (error as Error).message }, 503);
  }
});

app.get("/ws", (c) => {
  if (c.req.header("upgrade")?.toLowerCase() !== "websocket") {
    return c.text("Connect with a WebSocket.", 426);
  }
  // During shutdown a request can still arrive after we've closed every socket.
  if (hub.isShuttingDown()) return c.text("Restarting", 503);
  if (hub.atCapacity()) return c.text("Busy", 503);
  const meta = clientMeta(c.req.raw);
  if (hub.tooManyFrom(meta.ip)) return c.text("Too many connections from your network", 429);
  const { socket, response } = upgradeWebSocket(c.req.raw, { idleTimeout: 20 });
  hub.attach(socket, meta);
  return response;
});

// Read-only numbers are cached on Netlify's CDN ("durable" shares one copy
// across every edge), so visitors who are only reading don't wake the
// server: it can stay scaled to zero until someone plays. Browsers don't
// cache them; every deploy clears the CDN's copies.
//
// The CDN's cache key normally includes the whole query string, so
// "/api/stats?x=1", "?x=2"... would each miss and reach the server. These
// routes take no parameters: Netlify-Vary keys them on one the app never
// sends, so any query string is answered from the same cached copy.
const IGNORE_QUERY = { "Netlify-Vary": "query=v" };

app.get("/api/stats", async (c) =>
  c.json(await hub.statsSnapshot(), 200, {
    "Cache-Control": "no-store",
    "Netlify-CDN-Cache-Control": "public, durable, max-age=3, stale-while-revalidate=30",
    ...IGNORE_QUERY,
  }),
);

// What giftees want most and least, from every reveal so far.
app.get("/api/gifts", async (c) =>
  c.json(await mostWanted(), 200, {
    "Cache-Control": "public, max-age=30",
    "Netlify-CDN-Cache-Control": "public, durable, max-age=60, stale-while-revalidate=600",
    ...IGNORE_QUERY,
  }),
);

const TOKEN = /^[A-Za-z0-9_-]{22}$/;
type StoredCard = WishCard & { ownerHash?: string };

app.get("/api/card/:token", async (c) => {
  const token = c.req.param("token");
  if (!TOKEN.test(token)) return c.json({ error: "not-found" }, 404);
  clientMeta(c.req.raw);
  const stored = await kv().getJSON<StoredCard>(keys.card(token));
  if (!stored) return c.json({ error: "not-found" }, 404);
  // The owner's key hash stays on the server.
  const { ownerHash: _ownerHash, ...card } = stored;
  return c.json(card, 200, { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
});

// Only the player the card belongs to can delete it: their device got a key
// with the card, and it has to match. Anyone else with the link can only look.
app.delete("/api/card/:token", async (c) => {
  const token = c.req.param("token");
  if (!TOKEN.test(token)) return c.json({ error: "not-found" }, 404);
  clientMeta(c.req.raw);
  const stored = await kv().getJSON<StoredCard>(keys.card(token));
  if (!stored) return c.body(null, 204);
  const key = c.req.header("x-card-key") ?? "";
  if (stored.ownerHash && (!TOKEN.test(key) || sha256(key) !== stored.ownerHash)) {
    return c.json({ error: "not-owner", message: "Only the person this card belongs to can delete it." }, 403);
  }
  await kv().delete(keys.card(token));
  return c.body(null, 204);
});

app.all("/api/*", (c) => c.json({ error: "not-found" }, 404));

app.onError((error, c) => {
  console.error("[server]", error);
  return c.json({ error: "server-error" }, 500);
});

onStart(() => {
  console.log(`[server] instance ${INSTANCE_ID} starting`);
});

onShutdown(async ({ drained }) => {
  console.log(`[server] instance ${INSTANCE_ID} shutting down: saving rooms`);
  await hub.shutdown();
  await drained;
  await Promise.allSettled([flushStats(), flushGifts()]);
});

onHealthCheck(
  () => ({ namedMetrics: { rooms: hub.roomCount(), sockets: hub.socketCount() } }),
  { interval: 5_000 },
);

export default app;

export const config: Config = {
  path: ["/api/*", "/ws"],
  // Every room lives in this process's memory, so the game needs exactly one
  // instance: a second one would split a party in two. Free and Personal
  // plans only allow one anyway; this keeps it true on any plan, and caps
  // what the server can cost. It still scales to zero when idle.
  scale: { max: 1 },
  size: "small",
  // US East: closest to the judges. Players in India see about 200 ms, which
  // a turn-based game doesn't notice.
  region: "cmh",
};
