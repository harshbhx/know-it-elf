// The hub's defences, with fake sockets: guessing codes, flooding from one
// network, filling the server with rooms, and spamming restart drills.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as hub from "../netlify/server/hub.ts";
import { networkKey } from "../netlify/server/limits.ts";
import { memoryKV, setKV } from "../netlify/server/store.ts";
import type { ServerMessage } from "../shared/types.ts";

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
