// Local stand-in for Netlify Server, so the game runs on plain Node (22+)
// without the Netlify CLI. It does what the platform does for our entry file:
//   • calls the default export's fetch(request, context) inside the request
//     context store that @netlify/server's getContext() reads;
//   • hands WebSocket upgrades to upgradeWebSocket() through the same
//     request primitives the platform attaches;
//   • runs onStart hooks before listening and onShutdown hooks on Ctrl-C;
//   • only routes the server's configured paths (/api/*, /ws) to it.
// With --static it also serves dist/ with the same rewrites as netlify.toml.
//
// Usage: tsx scripts/dev-server.ts [--static] [--port 8788]
import http from "node:http";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import type { Duplex } from "node:stream";

process.env.KIE_STORE ??= "file";
process.env.KIE_DEPLOY_CONTEXT ??= "dev";

const args = process.argv.slice(2);
const STATIC = args.includes("--static");
const portFlag = args.indexOf("--port");
// Without --port, indexOf is -1 and args[0] (say "--static") isn't a port.
const PORT = Number((portFlag >= 0 ? args[portFlag + 1] : undefined) || process.env.PORT || 8788);
const COUNTRY = process.env.DEV_COUNTRY ?? "IN";

const STORE_KEY = Symbol.for("@netlify/functions/request-context-store");
const LIFECYCLE_KEY = Symbol.for("@netlify/server/lifecycle");
const PRIMITIVES = Symbol.for("$netlify.requestNodePrimitives");
const UPGRADED = Symbol.for("$netlify.responseUpgraded");

type Lifecycle = {
  start: (() => unknown)[];
  shutdown: ((ctx: { drained: Promise<void> }) => unknown)[];
  health: { hook: () => unknown; interval: number }[];
  started: boolean;
};

const als = new AsyncLocalStorage<{ context: unknown }>();
(globalThis as Record<symbol, unknown>)[STORE_KEY] = als;

const { default: app } = (await import("../netlify/server/index.ts")) as {
  default: { fetch: (request: Request, context: unknown) => Promise<Response> | Response };
};
const lifecycle = ((globalThis as Record<symbol, unknown>)[LIFECYCLE_KEY] ?? {
  start: [],
  shutdown: [],
  health: [],
  started: false,
}) as Lifecycle;
for (const hook of lifecycle.start) await hook();
lifecycle.started = true;

const background = new Set<Promise<unknown>>();

function makeContext(req: http.IncomingMessage) {
  const india = COUNTRY === "IN";
  return {
    geo: {
      city: india ? "Vadodara" : "Columbus",
      country: { code: COUNTRY, name: india ? "India" : COUNTRY },
      subdivision: { code: india ? "GJ" : "OH", name: india ? "Gujarat" : "Ohio" },
      timezone: india ? "Asia/Kolkata" : "America/New_York",
    },
    ip: req.socket.remoteAddress ?? "127.0.0.1",
    requestId: randomUUID(),
    deploy: { context: "dev", id: "dev", published: false, branch: "local" },
    site: { id: "local", name: "know-it-elf", url: `http://localhost:${PORT}` },
    server: { region: "local" },
    url: new URL(req.url ?? "/", `http://localhost:${PORT}`),
    waitUntil(promise: Promise<unknown>) {
      background.add(promise);
      void promise.finally(() => background.delete(promise));
    },
  };
}

function toRequest(req: http.IncomingMessage, body?: Buffer): Request {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) for (const v of value) headers.append(key, v);
    else if (value !== undefined) headers.set(key, value);
  }
  headers.set("x-country", COUNTRY);
  return new Request(new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`), {
    method: req.method,
    headers,
    body: body && body.length > 0 && req.method !== "GET" && req.method !== "HEAD" ? new Uint8Array(body) : undefined,
  });
}

const serverPaths = (path: string) => path === "/ws" || path.startsWith("/api/");
const spaPaths = (path: string) =>
  path === "/solo" || path === "/how" || path === "/join" || path === "/host" || /^\/(host|join|card)\//.test(path);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
  ".webp": "image/webp",
};

async function serveStatic(path: string, res: http.ServerResponse): Promise<void> {
  const dist = join(process.cwd(), "dist");
  // Like Netlify: client routes get the app, folders get their index.html (/docs/deploy → /docs/deploy/index.html).
  let target = spaPaths(path) ? "/index.html" : path.endsWith("/") ? `${path}index.html` : path;
  if (!extname(target)) {
    try {
      await readFile(join(dist, target, "index.html"));
      target = `${target}/index.html`;
    } catch {
      // not a folder
    }
  }
  const file = normalize(join(dist, target));
  if (!file.startsWith(dist)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(data);
  } catch {
    // Like Netlify: anything unclaimed gets dist/404.html with a 404 status.
    try {
      const page = await readFile(join(dist, "404.html"));
      res.writeHead(404, { "content-type": MIME[".html"]! }).end(page);
    } catch {
      res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
    }
  }
}

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://x").pathname;
  if (!serverPaths(path)) {
    if (STATIC) return serveStatic(path, res);
    res.writeHead(404, { "content-type": "text/plain" }).end("The game server only handles /api/* and /ws. Open the Vite dev server instead.");
    return;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const request = toRequest(req, Buffer.concat(chunks));
  const context = makeContext(req);
  try {
    const response = await als.run({ context }, () => app.fetch(request, context));
    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => (headers[key] = value));
    res.writeHead(response.status, headers);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error("[dev-server]", error);
    res.writeHead(500).end("Server error");
  }
});

server.on("upgrade", (req: http.IncomingMessage, socket: Duplex, head: Buffer) => {
  const path = new URL(req.url ?? "/", "http://x").pathname;
  if (path !== "/ws") {
    socket.destroy();
    return;
  }
  const request = toRequest(req);
  Object.defineProperty(request, PRIMITIVES, { value: { request: req, socket, head } });
  const context = makeContext(req);
  void als
    .run({ context }, async () => app.fetch(request, context))
    .then((response) => {
      if ((response as unknown as Record<symbol, unknown>)[UPGRADED]) return;
      socket.write(`HTTP/1.1 ${response.status} ${response.statusText || "Error"}\r\nConnection: close\r\n\r\n`);
      socket.destroy();
    })
    .catch((error) => {
      console.error("[dev-server] upgrade failed", error);
      socket.destroy();
    });
});

server.listen(PORT, () => {
  console.log(`[dev-server] Netlify Server stand-in on http://localhost:${PORT} (country ${COUNTRY}${STATIC ? ", serving dist/" : ""})`);
});

let stopping = false;
async function stop(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  console.log(`[dev-server] ${signal}: running shutdown hooks`);
  server.close();
  // Locally we give in-flight work 5 seconds (Netlify gives up to 90).
  const drained = Promise.race([
    Promise.allSettled([...background]).then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 5_000)),
  ]);
  await Promise.allSettled(lifecycle.shutdown.map((hook) => hook({ drained })));
  process.exit(0);
}
process.on("SIGINT", () => void stop("SIGINT"));
process.on("SIGTERM", () => void stop("SIGTERM"));
