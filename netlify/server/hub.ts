// The live side of the game: rooms in memory, sockets, timers, Tinsel's
// thinking, snapshots and restarts. The rules themselves live in shared/engine.ts.
import * as engine from "../../shared/engine.ts";
import { currencyForCountry } from "../../shared/deck.ts";
import { describe, heuristicCardRead } from "../../shared/elves.ts";
import type { ClientMessage, ClientRole, RoomState, ServerMessage } from "../../shared/types.ts";
import { aiMode, aiStats, cardRead, tinselRank } from "./ai.ts";
import { INSTANCE_ID, STARTED_AT, isRoomCode, newRoomCode, newSalt, newToken, randomSeed, sha256 } from "./runtime.ts";
import { bump, flushStats, getStats } from "./stats.ts";
import { flushGifts, tallyRevealedTurn } from "./gifts.ts";
import { Counter, RateLimit, networkKey } from "./limits.ts";
import { keys, kv } from "./store.ts";

export interface SocketLike {
  readonly readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
}

interface Conn {
  id: string;
  socket: SocketLike;
  role: ClientRole;
  room?: string;
  seatId?: string;
  isHost: boolean;
  ip: string;
  /** The network the limits count this socket under (undefined: the address isn't known). */
  net?: string;
  country?: string;
  messages: number[];
  helloTimer?: ReturnType<typeof setTimeout>;
  /** Hellos that failed (wrong code, wrong host token): too many and the socket is closed. */
  failedHellos: number;
  /** A hello is being handled; a second one waits its turn instead of binding the socket twice. */
  helloing?: boolean;
  /** Its room was just snapshotted for a restart: it's about to close with 1012. */
  closing?: boolean;
}

interface Entry {
  state: RoomState;
  conns: Set<Conn>;
  timer?: ReturnType<typeof setTimeout>;
  elfBusy: boolean;
  finalizing: boolean;
  finalized: boolean;
  persistTimer?: ReturnType<typeof setTimeout>;
  lastPhaseKey: string;
  /** Last time anyone connected, left or sent a message (for evicting idle rooms). */
  lastSeen: number;
  /** The network that opened the room, for its share of the day's AI calls. Unknown after a restore. */
  net?: string;
}

interface Snapshot {
  v: 1;
  reason: "shutdown" | "drill" | "checkpoint";
  savedAt: number;
  instance: string;
  state: RoomState;
  /** The network that started a solo game, so its share of the AI calls survives a restore. */
  net?: string;
}

export const LIMITS = {
  maxSockets: 150,
  /** One household (a party on one Wi-Fi) needs about ten; reconnects briefly double that. */
  socketsPerIp: 24,
  maxRooms: 80,
  /**
   * New solo games per network per ten minutes. Generous on purpose: rooms
   * nobody is connected to are put away when the server fills, so this only
   * stops churn, and an office of people trying the game shares one address.
   */
  soloRoomsPerIp: 12,
  /** A room with nobody connected for this long can be put away (saved to Blobs) to make room. */
  evictAfterMs: 60_000,
  failedHellos: 5,
  drillCooldownMs: 15_000,
  /**
   * A room with sockets open but nothing happening for this long (a TV left
   * on the finale, a solo game in a forgotten tab) gets its sockets closed
   * with 4005, so the server can scale to zero. One tap resumes it.
   */
  quietRoomMs: 20 * 60_000,
  maxMessageBytes: 4_096,
  messagesPer10s: 40,
  helloTimeoutMs: 10_000,
  snapshotMaxAgeMs: 2 * 60 * 60_000,
  idleRoomMs: 45 * 60_000,
};

const rooms = new Map<string, Entry>();
const restoring = new Map<string, Promise<Entry | undefined>>();
/** Rooms whose restart snapshot is still being written: a restore waits for it. */
const draining = new Map<string, Promise<unknown>>();
/** Codes with no snapshot in Blobs, remembered briefly so wrong codes don't hit Blobs every time. */
const missing = new Map<string, number>();
const socketsByIp = new Counter();
/** room code → last restart drill. Outside the room entry, because a drill replaces the entry. */
const lastDrill = new Map<string, number>();
const soloRoomsByIp = new RateLimit(LIMITS.soloRoomsPerIp, 10 * 60_000);
let shuttingDown = false;
let connCounter = 0;
let openConns = 0;

export const live = {
  lastSnapshotAt: 0,
  roomsRestored: 0,
  drills: 0,
  messages: 0,
};

const now = () => Date.now();

export function isShuttingDown(): boolean {
  return shuttingDown;
}

export function roomCount(): number {
  return rooms.size;
}

export function socketCount(): number {
  return openConns;
}

export function atCapacity(): boolean {
  return openConns >= LIMITS.maxSockets;
}

/** One network can't hold more than its share of the server's sockets. */
export function tooManyFrom(ip: string): boolean {
  const net = networkKey(ip);
  return net !== undefined && socketsByIp.get(net) >= LIMITS.socketsPerIp;
}

// ── Rooms ───────────────────────────────────────────────────────────────

function taken(code: string): boolean {
  return rooms.has(code);
}

function newEntry(state: RoomState, net?: string): Entry {
  return { state, conns: new Set(), elfBusy: false, finalizing: false, finalized: false, lastPhaseKey: phaseKey(state), lastSeen: now(), net };
}

/**
 * Makes space for a new room when the server is full: the room that has gone
 * longest with nobody connected is saved to Blobs (as on a restart) and
 * dropped from memory. If its players come back, it's restored from the
 * snapshot. Returns false when every room is in use.
 */
async function makeSpace(): Promise<boolean> {
  if (rooms.size < LIMITS.maxRooms) return true;
  const t = now();
  let idlest: Entry | undefined;
  for (const entry of rooms.values()) {
    if (entry.conns.size > 0 || entry.finalizing || entry.elfBusy || t - entry.lastSeen < LIMITS.evictAfterMs) continue;
    if (!idlest || entry.lastSeen < idlest.lastSeen) idlest = entry;
  }
  if (!idlest) return false;
  const code = idlest.state.code;
  if (idlest.timer) clearTimeout(idlest.timer);
  if (idlest.persistTimer) clearTimeout(idlest.persistTimer);
  rooms.delete(code);
  // A room nobody ever joined has nothing worth saving.
  if (idlest.state.phase !== "lobby" || idlest.state.seats.length > 0) {
    await persist(idlest, "checkpoint").catch((error) => console.error("[hub] evict persist failed", error));
    missing.delete(code);
  }
  console.log(`[hub] put away idle room ${code} to make space`);
  return rooms.size < LIMITS.maxRooms;
}

function phaseKey(state: RoomState): string {
  return `${state.phase}:${state.turnIndex}`;
}

export async function createPartyRoom(country?: string, net?: string): Promise<{ code: string; hostToken: string }> {
  if (!(await makeSpace())) throw new engine.GameError("busy", "The workshop is full right now. Try again in a minute!");
  const { currency, region } = currencyForCountry(country);
  const code = newRoomCode(taken);
  const hostToken = newToken();
  const state = engine.createRoom({ code, mode: "party", seed: randomSeed(), currency, region, now: now() });
  state.hostTokenHash = sha256(hostToken);
  rooms.set(code, newEntry(state, net));
  return { code, hostToken };
}

async function getOrRestore(code: string): Promise<Entry | undefined> {
  const existing = rooms.get(code);
  if (existing) return existing;
  // A drill's snapshot may still be on its way to Blobs: read it only once it's there.
  const drain = draining.get(code);
  if (drain) {
    await drain;
    const restored = rooms.get(code);
    if (restored) return restored;
  }
  if ((missing.get(code) ?? 0) > now()) return undefined;
  let pending = restoring.get(code);
  if (!pending) {
    pending = restoreFromSnapshot(code).finally(() => restoring.delete(code));
    restoring.set(code, pending);
  }
  return pending;
}

async function restoreFromSnapshot(code: string): Promise<Entry | undefined> {
  let snap: Snapshot | undefined;
  try {
    snap = await kv().getJSON<Snapshot>(keys.snapshot(code));
  } catch (error) {
    console.error("[hub] snapshot read failed", error);
    return undefined;
  }
  if (!snap || snap.v !== 1 || now() - snap.savedAt > LIMITS.snapshotMaxAgeMs) {
    if (missing.size > 10_000) missing.clear();
    missing.set(code, now() + 30_000);
    return undefined;
  }
  if (rooms.has(code)) return rooms.get(code);
  if (!(await makeSpace())) return undefined;
  const state = engine.restoreRoom(snap.state, snap.reason, now());
  const entry = newEntry(state, snap.net);
  rooms.set(code, entry);
  live.roomsRestored += 1;
  if (snap.reason === "shutdown") bump({ restartsSurvived: 1 });
  console.log(`[hub] restored room ${code} from a ${snap.reason} snapshot (instance ${snap.instance} → ${INSTANCE_ID})`);
  return entry;
}

async function persist(entry: Entry, reason: Snapshot["reason"]): Promise<void> {
  const snap: Snapshot = {
    v: 1,
    reason,
    savedAt: now(),
    instance: INSTANCE_ID,
    state: engine.snapshotOf(entry.state, now()),
    ...(entry.net ? { net: entry.net } : {}),
  };
  await kv().setJSON(keys.snapshot(entry.state.code), snap);
  live.lastSnapshotAt = snap.savedAt;
}

function schedulePersist(entry: Entry): void {
  if (entry.persistTimer) return;
  entry.persistTimer = setTimeout(() => {
    entry.persistTimer = undefined;
    if (rooms.get(entry.state.code) !== entry) return;
    persist(entry, "checkpoint").catch((error) => console.error("[hub] checkpoint failed", error));
  }, 1_500);
}

// ── Sockets ─────────────────────────────────────────────────────────────

export function attach(socket: SocketLike, meta: { ip: string; country?: string }): void {
  const conn: Conn = {
    id: `c${++connCounter}`,
    socket,
    role: "player",
    isHost: false,
    ip: meta.ip,
    net: networkKey(meta.ip),
    country: meta.country,
    messages: [],
    failedHellos: 0,
  };
  openConns += 1;
  if (conn.net) socketsByIp.add(conn.net);
  conn.helloTimer = setTimeout(() => {
    if (!conn.room) close(conn, 4000, "No hello");
  }, LIMITS.helloTimeoutMs);
  socket.onmessage = (event) => {
    void onMessage(conn, event.data);
  };
  socket.onclose = () => {
    openConns = Math.max(0, openConns - 1);
    if (conn.net) socketsByIp.remove(conn.net);
    if (conn.helloTimer) clearTimeout(conn.helloTimer);
    detach(conn);
  };
}

function send(conn: Conn, message: ServerMessage): void {
  if (conn.socket.readyState !== 1) return;
  try {
    conn.socket.send(JSON.stringify(message));
  } catch (error) {
    console.error("[hub] send failed", error);
  }
}

function close(conn: Conn, code: number, reason: string): void {
  try {
    conn.socket.close(code, reason);
  } catch {
    // Already closed.
  }
}

function sendError(conn: Conn, code: string, message: string): void {
  send(conn, { t: "error", code, message });
}

function decode(data: unknown): string | undefined {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
  if (ArrayBuffer.isView(data)) return new TextDecoder().decode(data);
  return undefined;
}

function rateLimited(conn: Conn): boolean {
  const t = now();
  conn.messages.push(t);
  while (conn.messages.length && t - conn.messages[0]! > 10_000) conn.messages.shift();
  return conn.messages.length > LIMITS.messagesPer10s;
}

async function onMessage(conn: Conn, data: unknown): Promise<void> {
  live.messages += 1;
  const text = decode(data);
  if (!text || text.length > LIMITS.maxMessageBytes) return sendError(conn, "bad-message", "That message was too big.");
  if (rateLimited(conn)) return sendError(conn, "slow-down", "Easy there, elf. Too many taps.");
  let message: ClientMessage;
  try {
    message = JSON.parse(text) as ClientMessage;
  } catch {
    return sendError(conn, "bad-message", "Couldn't read that.");
  }
  if (!message || typeof message !== "object" || typeof (message as { t?: unknown }).t !== "string") {
    return sendError(conn, "bad-message", "Couldn't read that.");
  }
  try {
    await handle(conn, message);
  } catch (error) {
    if (error instanceof engine.GameError) return sendError(conn, error.code, error.message);
    console.error("[hub] handler failed", error);
    sendError(conn, "server-error", "Something went wrong. Try again.");
  }
}

async function handle(conn: Conn, message: ClientMessage): Promise<void> {
  if (message.t === "ping") {
    send(conn, { t: "pong", at: Number(message.at) || 0, serverNow: now() });
    return;
  }
  if (message.t === "hello") {
    if (shuttingDown) {
      // This instance is on its way out: send the client to the next one.
      close(conn, 1012, "Server restarting");
      return;
    }
    if (conn.helloing) throw new engine.GameError("already-joined", "Already joining a room.");
    conn.helloing = true;
    try {
      await hello(conn, message);
    } catch (error) {
      // Guessing room codes or host tokens: a few tries, then the socket goes.
      conn.failedHellos += 1;
      if (conn.failedHellos >= LIMITS.failedHellos) {
        if (error instanceof engine.GameError) sendError(conn, error.code, error.message);
        close(conn, 4008, "Too many tries");
        return;
      }
      throw error;
    } finally {
      conn.helloing = false;
    }
    return;
  }
  // The room is being saved for a restart: the socket closes with 1012 in a moment and the
  // client re-syncs on reconnect, so a tap in between is dropped rather than half-applied.
  if (conn.closing) return;
  const entry = conn.room ? rooms.get(conn.room) : undefined;
  if (!entry) {
    sendError(conn, "no-room", "Say hello first.");
    return;
  }
  const state = entry.state;
  const t = now();
  entry.lastSeen = t;
  switch (message.t) {
    case "start":
      requireHost(conn, state);
      engine.startGame(state, t);
      break;
    case "line":
      requireSeat(conn);
      if (state.phase !== "lobby") throw new engine.GameError("bad-phase", "Lines can only change in the lobby.");
      engine.setLine(state, conn.seatId!, String(message.text ?? ""));
      break;
    case "rank":
      requireSeat(conn);
      engine.submitRanking(
        state,
        conn.seatId!,
        { first: String(message.first), second: String(message.second), third: String(message.third), ...(message.coal ? { coal: String(message.coal) } : {}) },
        t,
      );
      break;
    case "pick":
      requireSeat(conn);
      engine.submitPick(state, conn.seatId!, String(message.cardId), t);
      break;
    case "next":
      if (state.mode === "solo") requireSeat(conn);
      else requireHost(conn, state);
      // A double tap sends two: the second was pressed on the screen the first already left.
      if (message.phase !== undefined && (message.phase !== state.phase || message.turn !== state.turnIndex)) break;
      if (state.phase === "reveal" || state.phase === "scores") engine.advance(state, t);
      break;
    case "kick": {
      if (state.mode === "solo") throw new engine.GameError("not-host", "There's nobody to remove in a solo game.");
      requireHost(conn, state);
      const target = String(message.seatId);
      engine.removeSeat(state, target, t);
      for (const other of entry.conns) {
        if (other.seatId === target) {
          send(other, { t: "bye", reason: "The host removed you from this game." });
          close(other, 4003, "Removed");
        }
      }
      break;
    }
    case "drill":
      if (state.mode === "solo") requireSeat(conn);
      else requireHost(conn, state);
      if (t - (lastDrill.get(state.code) ?? 0) < LIMITS.drillCooldownMs) {
        throw new engine.GameError("slow-down", "One restart drill at a time. Try again in a few seconds.");
      }
      if (lastDrill.size > 1_000) lastDrill.clear();
      lastDrill.set(state.code, t);
      await drill(entry);
      return;
    default:
      sendError(conn, "bad-message", "Unknown message.");
      return;
  }
  afterChange(entry);
}

function requireSeat(conn: Conn): void {
  if (!conn.seatId) throw new engine.GameError("no-seat", "Join the game first.");
}

function requireHost(conn: Conn, state: RoomState): void {
  if (state.mode === "solo" ? !conn.seatId : !conn.isHost) {
    throw new engine.GameError("not-host", "Only the host screen can do that.");
  }
}

async function hello(conn: Conn, message: Extract<ClientMessage, { t: "hello" }>): Promise<void> {
  if (conn.room) throw new engine.GameError("already-joined", "Already in a room.");
  const role: ClientRole = message.role === "tv" || message.role === "solo" ? message.role : "player";
  conn.role = role;
  const room = typeof message.room === "string" ? message.room.toUpperCase() : undefined;
  // Typed by players, so anything but a string is ignored.
  const name = typeof message.name === "string" ? message.name : undefined;
  const line = typeof message.line === "string" ? message.line : undefined;

  if (role === "solo" && !room) {
    if (conn.net && !soloRoomsByIp.hit(conn.net)) {
      throw new engine.GameError("slow-down", "That's a lot of solo games. Try again in a few minutes.");
    }
    if (!(await makeSpace())) throw new engine.GameError("busy", "The workshop is full right now. Try again in a minute!");
    const { currency, region } = currencyForCountry(conn.country);
    const code = newRoomCode(taken, 6);
    const state = engine.createRoom({ code, mode: "solo", seed: randomSeed(), currency, region, now: now() });
    const entry = newEntry(state, conn.net);
    const seatToken = newToken();
    const seat = engine.addHuman(state, { seatId: "you", tokenHash: sha256(seatToken), name, line, now: now() });
    engine.startGame(state, now());
    // Registered only once the game exists, so a failed hello leaves nothing behind.
    rooms.set(code, entry);
    bind(conn, entry, seat.id);
    send(conn, { t: "welcome", room: code, seatId: seat.id, seatToken, state: engine.viewFor(state, viewer(conn), now()) });
    afterChange(entry);
    return;
  }

  if (!isRoomCode(room)) throw new engine.GameError("no-room", "That room code doesn't look right.");
  const entry = await getOrRestore(room);
  if (!entry) throw new engine.GameError("no-room", "We couldn't find that room. Check the code on the TV.");
  const state = entry.state;

  if (role === "tv") {
    if (state.mode !== "party" || !message.hostToken || sha256(String(message.hostToken)) !== state.hostTokenHash) {
      throw new engine.GameError("not-host", "This screen isn't the host of that room.");
    }
    conn.isHost = true;
    bind(conn, entry, undefined);
    send(conn, { t: "welcome", room, state: engine.viewFor(state, viewer(conn), now()) });
    afterChange(entry);
    return;
  }

  // Players (and a solo player coming back after a restart).
  if (message.seatToken) {
    const hash = sha256(String(message.seatToken));
    const seatId = Object.entries(state.auth).find(([, h]) => h === hash)?.[0];
    if (seatId) {
      bind(conn, entry, seatId);
      send(conn, { t: "welcome", room, seatId, state: engine.viewFor(state, viewer(conn), now()) });
      afterChange(entry);
      return;
    }
    if (state.mode === "solo") throw new engine.GameError("no-room", "That solo game has ended. Start a new one!");
  }
  if (state.mode !== "party") throw new engine.GameError("no-room", "That's a solo game.");
  const seatToken = newToken();
  const seat = engine.addHuman(state, {
    seatId: `p${Math.random().toString(36).slice(2, 8)}`,
    tokenHash: sha256(seatToken),
    name,
    line,
    now: now(),
  });
  bind(conn, entry, seat.id);
  send(conn, { t: "welcome", room, seatId: seat.id, seatToken, state: engine.viewFor(state, viewer(conn), now()) });
  afterChange(entry);
}

function viewer(conn: Conn): engine.Viewer {
  return { role: conn.role, seatId: conn.seatId };
}

function bind(conn: Conn, entry: Entry, seatId: string | undefined): void {
  if (conn.helloTimer) clearTimeout(conn.helloTimer);
  entry.lastSeen = now();
  conn.room = entry.state.code;
  conn.seatId = seatId;
  // A newer socket for the same seat (or the same host screen) replaces the old one.
  for (const other of entry.conns) {
    const sameSeat = seatId !== undefined && other.seatId === seatId;
    const sameHost = conn.isHost && other.isHost;
    if (other !== conn && (sameSeat || sameHost)) {
      entry.conns.delete(other);
      other.room = undefined;
      close(other, 4001, "Opened somewhere else");
    }
  }
  entry.conns.add(conn);
  if (seatId) engine.setConnected(entry.state, seatId, true);
  if (entry.state.timer.paused) engine.resumeTimer(entry.state, now());
}

function detach(conn: Conn): void {
  const entry = conn.room ? rooms.get(conn.room) : undefined;
  if (!entry || !entry.conns.has(conn)) return;
  entry.conns.delete(conn);
  entry.lastSeen = now();
  const state = entry.state;
  if (conn.seatId && ![...entry.conns].some((c) => c.seatId === conn.seatId)) {
    engine.setConnected(state, conn.seatId, false);
    engine.recheckPicking(state, now());
  }
  if (entry.conns.size === 0) {
    // Nobody is watching: freeze the clock until someone comes back.
    engine.pauseTimer(state, now());
    if (entry.timer) clearTimeout(entry.timer);
    entry.timer = undefined;
    persist(entry, "checkpoint").catch((error) => console.error("[hub] persist failed", error));
    return;
  }
  afterChange(entry);
}

// ── After every change ──────────────────────────────────────────────────

function afterChange(entry: Entry): void {
  if (rooms.get(entry.state.code) !== entry) return;
  const state = entry.state;
  entry.lastSeen = now();
  // Nobody is connected (say, the party's Wi-Fi dropped while Tinsel was thinking): hold the clock.
  if (entry.conns.size === 0) engine.pauseTimer(state, now());
  schedule(entry);
  if (state.phase === "reveal") tallyRevealedTurn(state);
  if (state.phase === "board" && !entry.elfBusy && entry.conns.size > 0) void decideElf(entry);
  if (state.phase === "finale" && !entry.finalized && !entry.finalizing && Object.keys(state.cards).length === 0) {
    void finalize(entry);
  }
  const key = phaseKey(state);
  if (key !== entry.lastPhaseKey) {
    entry.lastPhaseKey = key;
    schedulePersist(entry);
  }
  broadcast(entry);
}

function broadcast(entry: Entry): void {
  const t = now();
  for (const conn of entry.conns) send(conn, { t: "state", state: engine.viewFor(entry.state, viewer(conn), t) });
}

function schedule(entry: Entry): void {
  if (entry.timer) clearTimeout(entry.timer);
  entry.timer = undefined;
  const timer = entry.state.timer;
  if (timer.paused || timer.endsAt === undefined) return;
  const delay = Math.max(0, timer.endsAt - now());
  entry.timer = setTimeout(() => {
    entry.timer = undefined;
    if (rooms.get(entry.state.code) !== entry) return;
    engine.onTimer(entry.state, now());
    afterChange(entry);
  }, delay);
}

async function decideElf(entry: Entry): Promise<void> {
  entry.elfBusy = true;
  const state = entry.state;
  const turnIndex = state.turnIndex;
  let decision: engine.ElfDecision;
  try {
    const ctx = engine.elfContext(state);
    decision = engine.heuristicDecision(state);
    if (!ctx.cold) {
      const ai = await tinselRank({
        board: ctx.board,
        notes: engine.notebookLines(state),
        line: ctx.line,
        who: ctx.gifteeName === "Nani" ? "Nani, a 72-year-old grandmother" : "this player",
        network: entry.net,
      });
      const ranking = ai ? engine.validateElfRanking(ctx.board, ai.ranking) : undefined;
      if (ai && ranking && ranking.length === 3) decision = { ranking, read: ai.read, source: "ai" };
    }
  } catch (error) {
    console.error("[hub] elf decision failed", error);
    decision = engine.heuristicDecision(state);
  } finally {
    entry.elfBusy = false;
  }
  if (rooms.get(state.code) !== entry || state.phase !== "board" || state.turnIndex !== turnIndex) return;
  engine.applyElfDecision(state, decision, { salt: newSalt(), hash: sha256 }, now());
  afterChange(entry);
}

async function finalize(entry: Entry): Promise<void> {
  entry.finalizing = true;
  const state = entry.state;
  let written = 0;
  for (const seat of state.seats.filter((s) => s.kind === "human" && !state.left.includes(s.id))) {
    try {
      const notes = describe(state.notebook[seat.id], state.group, seat.line);
      const token = newToken();
      const draft = engine.buildWishCard(state, seat.id, token, undefined, now());
      if (!draft) continue;
      const read = await cardRead({
        notes,
        wants: draft.wants.map((w) => w.name),
        nopes: draft.nopes.map((n) => n.name),
        network: entry.net,
      }).catch(() => undefined);
      const card = { ...draft, elfRead: read ?? heuristicCardRead(state.notebook[seat.id]) };
      // The player's device gets a key to delete the card; the server keeps only its hash.
      const ownerKey = newToken();
      await kv().setJSON(keys.card(token), { ...card, ownerHash: sha256(ownerKey) });
      state.cards[seat.id] = token;
      state.cardKeys = { ...(state.cardKeys ?? {}), [seat.id]: ownerKey };
      written += 1;
    } catch (error) {
      console.error("[hub] wish card failed", error);
    }
  }
  bump({
    games: state.mode === "party" ? 1 : 0,
    soloGames: state.mode === "solo" ? 1 : 0,
    humanTurnsWon: state.humansVsElf.humans,
    elfTurnsWon: state.humansVsElf.elf,
    wishCards: written,
  });
  entry.finalizing = false;
  entry.finalized = true;
  afterChange(entry);
}

// ── Restart drill and shutdown ──────────────────────────────────────────

/**
 * Runs the real restart path for one room: snapshot to Blobs, drop it from
 * memory, close its sockets with 1012 so clients reconnect at once, and
 * rehydrate from the snapshot when they do.
 */
async function drill(entry: Entry): Promise<void> {
  const code = entry.state.code;
  // Take the room out of play first, so nothing changes between the snapshot and the restore.
  const conns = takeOutOfPlay(entry);
  const write = persist(entry, "drill");
  draining.set(code, write.catch(() => undefined));
  live.drills += 1;
  bump({ drills: 1 });
  try {
    await write;
  } finally {
    draining.delete(code);
    for (const conn of conns) close(conn, 1012, "Restart drill");
  }
}

/**
 * Stops a room's clocks, drops it from memory and unhooks its sockets (they
 * stay open until the caller closes them). After this, no message, timer or
 * disconnect can change the room, so a snapshot taken now is final.
 */
function takeOutOfPlay(entry: Entry): Conn[] {
  if (entry.timer) clearTimeout(entry.timer);
  if (entry.persistTimer) clearTimeout(entry.persistTimer);
  entry.timer = undefined;
  entry.persistTimer = undefined;
  engine.pauseTimer(entry.state, now());
  if (rooms.get(entry.state.code) === entry) rooms.delete(entry.state.code);
  const conns = [...entry.conns];
  for (const conn of conns) {
    conn.room = undefined;
    conn.closing = true;
  }
  entry.conns.clear();
  return conns;
}

export async function shutdown(): Promise<void> {
  shuttingDown = true;
  const entries = [...rooms.values()];
  // Out of play before saving: otherwise the 1012 closes below would mark seats offline,
  // end picking early and write a checkpoint over the shutdown snapshot.
  const conns = entries.flatMap(takeOutOfPlay);
  await Promise.allSettled(entries.map((entry) => persist(entry, "shutdown")));
  await Promise.allSettled([flushStats(), flushGifts()]);
  for (const conn of conns) close(conn, 1012, "Server restarting");
}

// ── Housekeeping ────────────────────────────────────────────────────────

/**
 * Once a minute: pause rooms that have gone quiet (their sockets close with
 * 4005 and the client shows a Resume button), and drop rooms nobody has
 * been in for 45 minutes. Netlify stops an instance after 5 minutes with no
 * requests and no open connections, so a forgotten tab doesn't keep the
 * server running.
 */
export function sweep(t = now()): void {
  for (const [code, entry] of rooms) {
    if (entry.conns.size > 0) {
      if (t - entry.lastSeen > LIMITS.quietRoomMs) {
        for (const conn of [...entry.conns]) close(conn, 4005, "Paused while quiet");
      }
      continue;
    }
    if (t - entry.state.lastActivityAt > LIMITS.idleRoomMs) {
      if (entry.timer) clearTimeout(entry.timer);
      if (entry.persistTimer) clearTimeout(entry.persistTimer);
      rooms.delete(code);
    }
  }
}

setInterval(() => sweep(), 60_000).unref?.();

export async function statsSnapshot() {
  const global = await getStats();
  const t = now();
  return {
    instance: INSTANCE_ID,
    uptimeMs: t - STARTED_AT,
    startedAt: STARTED_AT,
    replacedWithinMs: Math.max(0, STARTED_AT + 8 * 3600_000 - t),
    rooms: rooms.size,
    partyRooms: [...rooms.values()].filter((e) => e.state.mode === "party").length,
    soloRooms: [...rooms.values()].filter((e) => e.state.mode === "solo").length,
    sockets: openConns,
    lastSnapshotAt: live.lastSnapshotAt || null,
    roomsRestoredHere: live.roomsRestored,
    drillsHere: live.drills,
    store: kv().kind,
    ai: { mode: aiMode(t), calls: aiStats.calls, ok: aiStats.ok, failed: aiStats.failed, lastLatencyMs: aiStats.lastLatencyMs },
    global,
    serverNow: t,
  };
}

/** Test hook: forget everything. */
export function resetForTests(): void {
  for (const entry of rooms.values()) if (entry.timer) clearTimeout(entry.timer);
  rooms.clear();
  missing.clear();
  restoring.clear();
  draining.clear();
  lastDrill.clear();
  socketsByIp.reset();
  soloRoomsByIp.reset();
  shuttingDown = false;
  openConns = 0;
}
