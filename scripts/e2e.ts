// End-to-end check against the local Netlify Server stand-in (no browser).
// Plays a solo game, a party game, a restart drill and a real server restart
// (SIGTERM → onShutdown snapshot → new process → rehydrate) over WebSockets.
//
// Usage: npm run e2e
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import type { ServerMessage, ViewState } from "../shared/types.ts";

const PORT = 8799;
const BASE = `http://localhost:${PORT}`;
const STORE_DIR = mkdtempSync(join(tmpdir(), "kie-e2e-"));
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

let server: ChildProcess | undefined;

async function startServer(): Promise<void> {
  // Run node directly (not through npx) so SIGTERM reaches the server and its shutdown hooks.
  server = spawn(process.execPath, ["--import", "tsx", "scripts/dev-server.ts", "--port", String(PORT)], {
    env: { ...process.env, KIE_STORE: "file", KIE_STORE_DIR: STORE_DIR, AI_KILL: "1", DEV_COUNTRY: "IN" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stderr?.on("data", (d) => process.stderr.write(`[server] ${d}`));
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await sleep(150);
  }
  throw new Error("server didn't start");
}

async function stopServer(): Promise<void> {
  if (!server) return;
  const proc = server;
  server = undefined;
  await new Promise<void>((resolve) => {
    proc.once("exit", () => resolve());
    proc.kill("SIGTERM");
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Client {
  ws!: WebSocket;
  state?: ViewState;
  seatId?: string;
  seatToken?: string;
  room?: string;
  errors: string[] = [];
  closeCode?: number;
  bye?: string;
  private waiters: (() => void)[] = [];

  async open(): Promise<this> {
    this.ws = new WebSocket(`ws://localhost:${PORT}/ws`);
    this.ws.on("message", (data) => {
      const msg = JSON.parse(String(data)) as ServerMessage;
      if (msg.t === "welcome") {
        this.room = msg.room;
        this.seatId = msg.seatId ?? this.seatId;
        this.seatToken = msg.seatToken ?? this.seatToken;
        this.state = msg.state;
      } else if (msg.t === "state") this.state = msg.state;
      else if (msg.t === "error") this.errors.push(msg.code);
      else if (msg.t === "bye") this.bye = msg.reason;
      for (const w of this.waiters.splice(0)) w();
    });
    this.ws.on("close", (code) => {
      this.closeCode = code;
      for (const w of this.waiters.splice(0)) w();
    });
    await new Promise<void>((resolve, reject) => {
      this.ws.once("open", () => resolve());
      this.ws.once("error", reject);
    });
    return this;
  }

  send(message: object): void {
    this.ws.send(JSON.stringify(message));
  }

  async until(check: (c: this) => boolean, label: string, timeoutMs = 8_000): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (!check(this)) {
      const left = deadline - Date.now();
      if (left <= 0) throw new Error(`timed out waiting for: ${label} (phase=${this.state?.phase}, turn=${this.state?.turnIndex}, errors=${this.errors})`);
      await Promise.race([new Promise<void>((r) => this.waiters.push(r)), sleep(Math.min(left, 250))]);
    }
  }

  phase(phase: string, turn?: number): Promise<void> {
    return this.until((c) => c.state?.phase === phase && (turn === undefined || c.state.turnIndex === turn), `${phase}${turn ?? ""}`);
  }

  close(): void {
    this.ws.close();
  }
}

function verifySeal(state: ViewState): void {
  const reveal = state.turn!.reveal!;
  assert.ok(reveal.elf.pick && reveal.elf.salt, "elf pick and salt are revealed");
  assert.equal(sha(`${reveal.elf.pick}:${reveal.elf.salt}`), state.turn!.elfSeal, "Tinsel's seal verifies");
}

async function soloGame(): Promise<void> {
  const me = await new Client().open();
  me.send({ t: "hello", role: "solo", name: "Judge", line: "training for a marathon" });
  for (let turn = 0; turn < 2; turn++) {
    await me.phase("picking", turn);
    assert.equal(me.state!.turn!.gifteeId, me.seatId);
    assert.ok(me.state!.turn!.elfSeal, "Tinsel sealed before I ranked");
    const [a, b, c] = me.state!.turn!.board.map((card) => card.id);
    me.send({ t: "rank", first: a, second: b, third: c });
    await me.phase("reveal", turn);
    verifySeal(me.state!);
    assert.ok(me.state!.notebook!.lines.length > 0, "the notebook has lines after a reveal");
    me.send({ t: "next" });
  }
  await me.phase("picking", 2);
  assert.equal(me.state!.turn!.gifteeId, "nani");
  me.send({ t: "pick", cardId: me.state!.turn!.board[0]!.id });
  await me.phase("reveal", 2);
  me.send({ t: "next" });
  await me.phase("finale");
  await me.until((c) => !!c.state?.you?.cardToken, "wish card token");
  // The two boards this player ranked are counted in "what giftees want"; Nani's isn't.
  const wanted = (await (await fetch(`${BASE}/api/gifts`)).json()) as { boards: number; wanted: { id: string; first: number }[] };
  assert.equal(wanted.boards, 2, "both of the player's boards were tallied, and Nani's wasn't");
  assert.ok(wanted.wanted.some((w) => w.first > 0), "a 1st choice was tallied");
  const res = await fetch(`${BASE}/api/card/${me.state!.you!.cardToken}`);
  assert.equal(res.status, 200);
  const card = (await res.json()) as { wants: unknown[]; archetype: string; ownerHash?: string };
  assert.ok(card.wants.length > 0 && card.archetype, "wish card has wants and an archetype");
  assert.ok(!("ownerHash" in card), "the owner's key hash stays on the server");
  // Someone the link was shared with can look, but not delete.
  const token = me.state!.you!.cardToken!;
  const key = me.state!.you!.cardKey;
  assert.ok(key, "the player gets a key to delete their card");
  assert.equal((await fetch(`${BASE}/api/card/${token}`, { method: "DELETE" })).status, 403);
  assert.equal((await fetch(`${BASE}/api/card/${token}`, { method: "DELETE", headers: { "X-Card-Key": "x".repeat(22) } })).status, 403);
  assert.equal((await fetch(`${BASE}/api/card/${token}`)).status, 200);
  const del = await fetch(`${BASE}/api/card/${token}`, { method: "DELETE", headers: { "X-Card-Key": key } });
  assert.equal(del.status, 204);
  assert.equal((await fetch(`${BASE}/api/card/${token}`)).status, 404);
  me.close();
  console.log("✓ solo game, sealed elf, most-wanted tally, wish card, owner-only delete");
}

async function soloDrill(): Promise<void> {
  const me = await new Client().open();
  me.send({ t: "hello", role: "solo" });
  await me.phase("picking", 0);
  const board = me.state!.turn!.board.map((c) => c.id).join();
  me.send({ t: "drill" });
  await me.until((c) => c.closeCode === 1012, "1012 close");
  const back = await new Client().open();
  back.seatToken = me.seatToken;
  back.send({ t: "hello", role: "solo", room: me.room, seatToken: me.seatToken });
  await back.phase("picking", 0);
  assert.equal(back.state!.restored?.reason, "drill");
  assert.equal(back.state!.turn!.board.map((c) => c.id).join(), board, "same board after the drill");
  back.close();
  console.log("✓ restart drill: snapshot → 1012 → rehydrate");
}

async function partyGame(): Promise<void> {
  const res = await fetch(`${BASE}/api/rooms`, { method: "POST" });
  assert.equal(res.status, 201);
  const { code, hostToken } = (await res.json()) as { code: string; hostToken: string };
  const tv = await new Client().open();
  tv.send({ t: "hello", role: "tv", room: code, hostToken });
  await tv.phase("lobby");

  const bad = await new Client().open();
  bad.send({ t: "hello", role: "tv", room: code, hostToken: "nope" });
  await bad.until((c) => c.errors.includes("not-host"), "fake host rejected");
  bad.close();

  const players: Client[] = [];
  for (const name of ["Asha", "Dev", "Priya", "Kicked"]) {
    const p = await new Client().open();
    p.send({ t: "hello", role: "player", room: code, name, line: name === "Asha" ? "learning pottery" : undefined });
    await p.until((c) => !!c.seatId, `${name} joined`);
    players.push(p);
  }
  const kicked = players.pop()!;
  tv.send({ t: "kick", seatId: kicked.seatId });
  await kicked.until((c) => !!c.bye, "kicked player told");
  await tv.until((c) => c.state!.seats.filter((s) => s.kind === "human").length === 3, "3 humans left");

  players[0]!.send({ t: "pick", cardId: "p01" });
  await players[0]!.until((c) => c.errors.includes("bad-phase"), "pick in lobby rejected");
  players[0]!.ws.send("not json");
  await players[0]!.until((c) => c.errors.includes("bad-message"), "garbage rejected");

  tv.send({ t: "start" });
  const turns = 3 * 2; // three humans play two laps
  for (let turn = 0; turn < turns; turn++) {
    await tv.phase("picking", turn);
    const gifteeId = tv.state!.turn!.gifteeId;
    const board = tv.state!.turn!.board.map((c) => c.id);
    for (const p of players) {
      if (p.seatId === gifteeId) p.send({ t: "rank", first: board[0], second: board[1], third: board[2], coal: board[7] });
      else p.send({ t: "pick", cardId: board[turn % 2 === 0 ? 0 : 5] });
    }
    await tv.phase("reveal", turn);
    verifySeal(tv.state!);
    tv.send({ t: "next" });
    await tv.until((c) => c.state!.phase !== "reveal" || c.state!.turnIndex !== turn, "left the reveal");
    if (tv.state!.phase === "scores") tv.send({ t: "next" });
  }
  await tv.phase("finale");
  const { humans, elf } = tv.state!.humansVsElf;
  assert.equal(humans + elf, turns, "every turn counted in Humans vs Elf");
  assert.ok((tv.state!.awards ?? []).some((a) => a.id === "head-elf"));
  for (const p of players) {
    await p.until((c) => !!c.state?.you?.cardToken, "player wish card");
    assert.equal((await fetch(`${BASE}/api/card/${p.state!.you!.cardToken}`)).status, 200);
  }
  for (const c of [tv, ...players]) c.close();
  console.log(`✓ party game: kick, validation, ${turns} turns, awards, wish cards (humans ${humans} – elf ${elf})`);
}

async function realRestart(): Promise<void> {
  const res = await fetch(`${BASE}/api/rooms`, { method: "POST" });
  const { code, hostToken } = (await res.json()) as { code: string; hostToken: string };
  const tv = await new Client().open();
  tv.send({ t: "hello", role: "tv", room: code, hostToken });
  const a = await new Client().open();
  a.send({ t: "hello", role: "player", room: code, name: "A" });
  const b = await new Client().open();
  b.send({ t: "hello", role: "player", room: code, name: "B" });
  await b.until((c) => !!c.seatId, "B joined");
  await a.until((c) => !!c.seatId, "A joined");
  tv.send({ t: "start" });
  await tv.phase("picking", 0);
  const giftee = tv.state!.turn!.gifteeId;
  const giver = [a, b].find((p) => p.seatId !== giftee)!;
  giver.send({ t: "pick", cardId: tv.state!.turn!.board[3]!.id });
  await tv.until((c) => c.state!.turn!.locked.includes(giver.seatId!), "giver locked before restart");
  const remainingBefore = tv.state!.timer.remainingMs!;

  await stopServer(); // SIGTERM → onShutdown → snapshot to the store → close 1012
  await tv.until((c) => c.closeCode !== undefined, "tv socket closed");
  assert.equal(tv.closeCode, 1012, "clients are told the server is restarting");
  await startServer();

  const tv2 = await new Client().open();
  tv2.send({ t: "hello", role: "tv", room: code, hostToken });
  await tv2.phase("picking", 0);
  assert.equal(tv2.state!.restored?.reason, "shutdown");
  assert.equal(tv2.state!.restartsSurvived, 1);
  assert.ok(tv2.state!.turn!.locked.includes(giver.seatId!), "the giver's sealed pick survived");
  assert.ok(tv2.state!.timer.remainingMs! >= 5_000 && tv2.state!.timer.remainingMs! <= remainingBefore + 1_000, "timer resumed, not expired");

  const [a2, b2] = [new Client(), new Client()];
  await a2.open();
  await b2.open();
  a2.send({ t: "hello", role: "player", room: code, seatToken: a.seatToken });
  b2.send({ t: "hello", role: "player", room: code, seatToken: b.seatToken });
  await a2.until((c) => c.seatId === a.seatId, "A got the same seat back");
  await b2.until((c) => c.seatId === b.seatId, "B got the same seat back");
  const gifteeClient = [a2, b2].find((p) => p.seatId === giftee)!;
  const board = tv2.state!.turn!.board.map((c) => c.id);
  gifteeClient.send({ t: "rank", first: board[3], second: board[1], third: board[2] });
  await tv2.phase("reveal", 0);
  assert.equal(tv2.state!.turn!.reveal!.points[giver.seatId!], 3, "the pick made before the restart scored");
  for (const c of [tv2, a2, b2]) c.close();
  const stats = (await (await fetch(`${BASE}/api/stats`)).json()) as { global: { restartsSurvived: number }; roomsRestoredHere: number };
  assert.ok(stats.roomsRestoredHere >= 1);
  console.log("✓ real restart: SIGTERM, snapshot, new process, same seats, timer resumed, pick kept");
}

/** One network can't hold the whole server's sockets. */
async function socketCap(): Promise<void> {
  const held: Client[] = [];
  let refused = false;
  for (let i = 0; i < 40 && !refused; i++) {
    try {
      held.push(await new Client().open());
    } catch {
      refused = true;
    }
  }
  assert.ok(refused, "the server refused a socket before one network held 40");
  assert.ok(held.length >= 20, `a party's worth of sockets is fine (got ${held.length})`);
  for (const c of held) c.close();
  console.log(`✓ one network can hold ${held.length} sockets, not the whole server`);
}

async function main(): Promise<void> {
  await startServer();
  try {
    const health = await (await fetch(`${BASE}/api/health`)).json();
    assert.equal((health as { ok: boolean }).ok, true);
    const boot = (await (await fetch(`${BASE}/api/boot`)).json()) as { currency: string };
    assert.equal(boot.currency, "INR");
    assert.equal((await fetch(`${BASE}/api/nope`)).status, 404);
    // Read-only numbers are cached on Netlify's CDN, so readers don't wake the server.
    for (const path of ["/api/gifts", "/api/stats"]) {
      const res = await fetch(`${BASE}${path}?bust=${Date.now()}`);
      const cdn = res.headers.get("netlify-cdn-cache-control") ?? "";
      assert.ok(cdn.includes("durable") && cdn.includes("stale-while-revalidate"), `${path} is cached on the CDN`);
      assert.equal(res.headers.get("netlify-vary"), "query=v", `${path} ignores query strings in the cache key`);
    }
    assert.equal((await fetch(`${BASE}/api/card/short`)).status, 404);
    await soloGame();
    await soloDrill();
    await partyGame();
    await realRestart();
    await socketCap();
    console.log("\nAll end-to-end checks passed.");
  } finally {
    await stopServer();
  }
}

main().catch(async (error) => {
  console.error("\n✗", error);
  await stopServer();
  process.exit(1);
});
