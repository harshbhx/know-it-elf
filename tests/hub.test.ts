// The hub's defences, with fake sockets: guessing codes, flooding from one
// network, filling the server with rooms, and spamming restart drills.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as hub from "../netlify/server/hub.ts";
import { networkKey } from "../netlify/server/limits.ts";
import { keys, memoryKV, setKV, type KV } from "../netlify/server/store.ts";
import type { RoomState, ServerMessage, ViewState } from "../shared/types.ts";

class FakeSocket implements hub.SocketLike {
  readyState = 1;
  sent: ServerMessage[] = [];
  closed?: { code?: number; reason?: string };
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;

  send(data: string): void {
    this.sent.push(JSON.parse(data) as ServerMessage);
  }

  close(code?: number, reason?: string): void {
    if (this.closed) return;
    this.closed = { code, reason };
    this.readyState = 3;
    this.onclose?.({ code } as CloseEvent);
  }

  receive(message: unknown): void {
    this.onmessage?.({ data: JSON.stringify(message) } as MessageEvent);
  }

  errors(): string[] {
    return this.sent.filter((m): m is Extract<ServerMessage, { t: "error" }> => m.t === "error").map((m) => m.code);
  }

  welcome() {
    return this.sent.find((m): m is Extract<ServerMessage, { t: "welcome" }> => m.t === "welcome");
  }

  /** The newest view this socket was sent. */
  view(): ViewState | undefined {
    for (let i = this.sent.length - 1; i >= 0; i--) {
      const m = this.sent[i]!;
      if (m.t === "state" || m.t === "welcome") return m.state;
    }
    return undefined;
  }
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

function connect(ip = "203.0.113.7"): FakeSocket {
  const socket = new FakeSocket();
  hub.attach(socket, { ip });
  return socket;
}

describe("hub defences", () => {
  const saved = { ...hub.LIMITS };
  beforeEach(() => {
    setKV(memoryKV());
    hub.resetForTests();
  });
  afterEach(() => {
    Object.assign(hub.LIMITS, saved);
    vi.useRealTimers();
    hub.resetForTests();
    setKV(undefined);
  });

  it("closes a socket after five failed hellos", async () => {
    const socket = connect();
    for (let i = 0; i < 5; i++) {
      socket.receive({ t: "hello", role: "player", room: "QQQQ" });
      await tick();
    }
    expect(socket.errors().filter((c) => c === "no-room")).toHaveLength(5);
    expect(socket.closed?.code).toBe(4008);
  });

  it("caps the sockets one network can hold", () => {
    const held = Array.from({ length: hub.LIMITS.socketsPerIp }, () => connect("198.51.100.1"));
    expect(hub.tooManyFrom("198.51.100.1")).toBe(true);
    expect(hub.tooManyFrom("198.51.100.2")).toBe(false);
    held[0]!.close();
    expect(hub.tooManyFrom("198.51.100.1")).toBe(false);
    for (const socket of held) socket.close();
  });

  it("limits how many solo games one network starts", async () => {
    for (let i = 0; i < hub.LIMITS.soloRoomsPerIp; i++) {
      const socket = connect();
      socket.receive({ t: "hello", role: "solo" });
      await tick();
      expect(socket.welcome()).toBeTruthy();
      socket.close();
    }
    const one = connect();
    one.receive({ t: "hello", role: "solo" });
    await tick();
    expect(one.errors()).toContain("slow-down");
    // Another network is unaffected.
    const other = connect("192.0.2.9");
    other.receive({ t: "hello", role: "solo" });
    await tick();
    expect(other.welcome()).toBeTruthy();
  });

  it("puts away the idlest room when full, and brings it back when its player returns", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    hub.LIMITS.maxRooms = 2;
    // A solo game that its player left.
    const player = connect();
    player.receive({ t: "hello", role: "solo", name: "Asha" });
    await tick();
    const { room, seatToken } = player.welcome()!;
    player.close();
    await tick();
    await hub.createPartyRoom();
    // Full, and nothing has been idle for a minute yet.
    await expect(hub.createPartyRoom()).rejects.toThrow(/full/);
    vi.setSystemTime(Date.now() + hub.LIMITS.evictAfterMs + 1_000);
    // The solo game and the unused party room are idle now: the solo game is older.
    await hub.createPartyRoom();
    expect(hub.roomCount()).toBe(2);
    // Asha comes back: her game is restored from the snapshot (the unused party room makes way).
    vi.setSystemTime(Date.now() + hub.LIMITS.evictAfterMs + 1_000);
    const back = connect();
    back.receive({ t: "hello", role: "player", room, seatToken });
    await tick();
    expect(back.welcome()?.room).toBe(room);
    expect(back.welcome()?.state.seats.find((s) => s.id === back.welcome()?.seatId)?.name).toBe("Asha");
  });

  it("allows one restart drill at a time", async () => {
    const player = connect();
    player.receive({ t: "hello", role: "solo" });
    await tick();
    const { room, seatToken } = player.welcome()!;
    player.receive({ t: "drill" });
    await tick();
    expect(player.closed?.code).toBe(1012);
    const back = connect();
    back.receive({ t: "hello", role: "player", room, seatToken });
    await tick();
    expect(back.welcome()).toBeTruthy();
    back.receive({ t: "drill" });
    await tick();
    expect(back.errors()).toContain("slow-down");
    expect(back.closed).toBeUndefined();
  });

  it("counts IPv6 by /64, and never limits an address it doesn't know", async () => {
    expect(networkKey("203.0.113.7")).toBe("203.0.113.7");
    expect(networkKey("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(networkKey("2001:db8:85a3:12:8a2e:370:7334:1")).toBe("2001:db8:85a3:12::/64");
    expect(networkKey("2001:0db8:85a3:0012::9")).toBe("2001:db8:85a3:12::/64");
    expect(networkKey("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(networkKey("unknown")).toBeUndefined();
    expect(networkKey("")).toBeUndefined();
    // Two addresses in one /64 share a limit.
    const held = Array.from({ length: hub.LIMITS.socketsPerIp }, (_, i) => connect(`2001:db8:85a3:12::${i + 1}`));
    expect(hub.tooManyFrom("2001:db8:85a3:12::ffff")).toBe(true);
    for (const socket of held) socket.close();
    // An unknown address only meets the server-wide caps.
    const unknown = Array.from({ length: hub.LIMITS.socketsPerIp + 5 }, () => connect("unknown"));
    expect(hub.tooManyFrom("unknown")).toBe(false);
    for (const socket of unknown) socket.close();
    for (let i = 0; i < hub.LIMITS.soloRoomsPerIp + 2; i++) {
      const socket = connect("unknown");
      socket.receive({ t: "hello", role: "solo" });
      await tick();
      expect(socket.welcome()).toBeTruthy();
      socket.close();
    }
  });

  it("pauses a room that's gone quiet, and its player can resume it", async () => {
    const player = connect();
    player.receive({ t: "hello", role: "solo" });
    await tick();
    const { room, seatToken } = player.welcome()!;
    hub.sweep(Date.now() + hub.LIMITS.quietRoomMs - 1_000);
    expect(player.closed).toBeUndefined();
    hub.sweep(Date.now() + hub.LIMITS.quietRoomMs + 1_000);
    expect(player.closed?.code).toBe(4005);
    const back = connect();
    back.receive({ t: "hello", role: "player", room, seatToken });
    await tick();
    expect(back.welcome()?.room).toBe(room);
  });

  it("doesn't put the AI's error text in the public stats", async () => {
    const stats = await hub.statsSnapshot();
    expect(stats.ai).not.toHaveProperty("lastError");
  });
});

interface SavedSnapshot {
  reason: string;
  net?: string;
  state: RoomState;
}

/** A party of three on phones and a TV, in picking: the giftee has ranked, one giver has picked, one hasn't. */
async function partyMidPicking() {
  const { code, hostToken } = await hub.createPartyRoom();
  const tv = connect("192.0.2.1");
  tv.receive({ t: "hello", role: "tv", room: code, hostToken });
  await tick();
  const phones: FakeSocket[] = [];
  for (const [i, name] of ["Asha", "Ben", "Cara"].entries()) {
    const phone = connect(`192.0.2.${i + 2}`);
    phone.receive({ t: "hello", role: "player", room: code, name });
    await tick();
    phones.push(phone);
  }
  tv.receive({ t: "start" });
  await tick();
  await tick();
  const view = tv.view()!;
  expect(view.phase).toBe("picking");
  const turn = view.turn!;
  const [a, b, c] = turn.board.map((card) => card.id);
  const seatOf = (phone: FakeSocket) => phone.welcome()!.seatId;
  const giftee = phones.find((p) => seatOf(p) === turn.gifteeId)!;
  const givers = phones.filter((p) => p !== giftee);
  giftee.receive({ t: "rank", first: a, second: b, third: c });
  givers[0]!.receive({ t: "pick", cardId: a });
  await tick();
  return { code, tv, phones, givers, seatOf };
}

describe("restarts and races (audit fixes)", () => {
  let store: KV;
  beforeEach(() => {
    store = memoryKV();
    setKV(store);
    hub.resetForTests();
  });
  afterEach(() => {
    hub.resetForTests();
    setKV(undefined);
  });

  it("saves a real shutdown as it was: the game doesn't play on while the sockets close", async () => {
    const { code, tv, phones, givers, seatOf } = await partyMidPicking();
    await hub.shutdown();
    for (const socket of [tv, ...phones]) expect(socket.closed?.code).toBe(1012);
    await tick();
    const snap = (await store.getJSON<SavedSnapshot>(keys.snapshot(code)))!;
    expect(snap.reason).toBe("shutdown");
    expect(snap.state.phase).toBe("picking");
    // The giver who hadn't picked still gets to, after the restart.
    expect(snap.state.turns[0]!.locked).not.toContain(seatOf(givers[1]!));
  });

  it("drops a tap made while a drill is saving, instead of acknowledging it and losing it", async () => {
    const slow: KV = {
      ...store,
      kind: "memory",
      getJSON: (key) => store.getJSON(key),
      delete: (key) => store.delete(key),
      setJSON: async (key, value) => {
        await new Promise((resolve) => setTimeout(resolve, 40));
        await store.setJSON(key, value);
      },
    };
    setKV(slow);
    const player = connect();
    player.receive({ t: "hello", role: "solo" });
    await tick();
    await tick();
    const { room, seatToken } = player.welcome()!;
    const [a, b, c] = player.view()!.turn!.board.map((card) => card.id);
    player.receive({ t: "drill" });
    player.receive({ t: "rank", first: a, second: b, third: c });
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(player.closed?.code).toBe(1012);
    expect(player.view()!.you?.locked).toBe(false);
    const back = connect();
    back.receive({ t: "hello", role: "player", room, seatToken });
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(back.welcome()!.state.you?.locked).toBe(false);
  });

  it("keeps a solo game's network through a drill, so its share of AI calls still applies", async () => {
    const player = connect("198.51.100.20");
    player.receive({ t: "hello", role: "solo" });
    await tick();
    const { room } = player.welcome()!;
    player.receive({ t: "drill" });
    await tick();
    const snap = (await store.getJSON<SavedSnapshot>(keys.snapshot(room)))!;
    expect(snap.net).toBe(networkKey("198.51.100.20"));
  });

  it("ignores a name or line that isn't text, and leaves no empty room behind", async () => {
    const player = connect();
    player.receive({ t: "hello", role: "solo", name: { bad: true }, line: 42 });
    await tick();
    expect(player.errors()).toEqual([]);
    expect(player.welcome()).toBeTruthy();
    expect(hub.roomCount()).toBe(1);
  });

  it("won't let a solo player remove a seat", async () => {
    const player = connect();
    player.receive({ t: "hello", role: "solo" });
    await tick();
    player.receive({ t: "kick", seatId: "you" });
    await tick();
    expect(player.errors()).toContain("not-host");
    expect(player.closed).toBeUndefined();
  });

  it("binds a socket once even if it says hello twice", async () => {
    const { code } = await hub.createPartyRoom();
    const phone = connect();
    phone.receive({ t: "hello", role: "player", room: code, name: "One" });
    phone.receive({ t: "hello", role: "player", room: code, name: "Two" });
    await tick();
    expect(phone.sent.filter((m) => m.t === "welcome")).toHaveLength(1);
    expect(phone.errors()).toContain("already-joined");
    expect(phone.view()!.seats.filter((s) => s.kind === "human")).toHaveLength(1);
  });

  it("ignores a doubled Next, so the scores always show", async () => {
    const { tv, givers } = await partyMidPicking();
    givers[1]!.receive({ t: "pick", cardId: tv.view()!.turn!.board[1]!.id });
    await tick();
    expect(tv.view()!.phase).toBe("reveal");
    const turn = tv.view()!.turnIndex;
    tv.receive({ t: "next", phase: "reveal", turn });
    tv.receive({ t: "next", phase: "reveal", turn });
    await tick();
    expect(tv.view()!.phase).toBe("scores");
  });
});
