import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  ELF_IDS,
  LIMITS,
  addHuman,
  advance,
  applyElfDecision,
  buildWishCard,
  createRoom,
  currentTurn,
  heuristicDecision,
  onTimer,
  pointsFor,
  removeSeat,
  restoreRoom,
  resumeTimer,
  setConnected,
  snapshotOf,
  startGame,
  submitPick,
  submitRanking,
  validateElfRanking,
  viewFor,
  waitingFor,
  GameError,
  OFF_NOTES_READ,
  recheckPicking,
} from "../shared/engine.ts";
import { getItem } from "../shared/deck.ts";
import type { RoomState } from "../shared/types.ts";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const seal = { salt: "salt", hash: sha };

function party(n: number, now = 1_000): { state: RoomState; ids: string[] } {
  const state = createRoom({ code: "ABCD", mode: "party", seed: 42, currency: "INR", region: "IN", now });
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    const seat = addHuman(state, { seatId: `h${i}`, tokenHash: `t${i}`, name: `P${i}`, now });
    ids.push(seat.id);
  }
  return { state, ids };
}

function elfGo(state: RoomState, now: number) {
  applyElfDecision(state, heuristicDecision(state), seal, now);
}

/** Plays the current turn: the giftee ranks the first three cards, givers pick card #0. */
function playTurn(state: RoomState, now: number) {
  const turn = currentTurn(state)!;
  const [a, b, c, d] = turn.board.map((card) => card.id);
  for (const seat of state.seats.filter((s) => s.kind === "human")) {
    if (seat.id === turn.gifteeId) continue;
    submitPick(state, seat.id, a!, now);
  }
  if (turn.gifteeId.startsWith("h")) submitRanking(state, turn.gifteeId, { first: a!, second: b!, third: c!, coal: d! }, now);
}

describe("scoring", () => {
  const ranking = { first: "a", second: "b", third: "c", coal: "d" };
  it("scores every outcome", () => {
    expect(pointsFor(ranking, "a")).toBe(3);
    expect(pointsFor(ranking, "b")).toBe(2);
    expect(pointsFor(ranking, "c")).toBe(1);
    expect(pointsFor(ranking, "d")).toBe(-1);
    expect(pointsFor(ranking, "e")).toBe(0);
    expect(pointsFor(ranking, undefined)).toBe(0);
  });
});

describe("party game", () => {
  it("plays a full 4-player game to the finale with awards and wish cards", () => {
    const { state, ids } = party(4);
    let now = 2_000;
    startGame(state, now);
    expect(state.order).toEqual(ids);
    expect(state.seats.some((s) => s.id === ELF_IDS.tinsel)).toBe(true);
    expect(state.seats.some((s) => s.id === ELF_IDS.sprig)).toBe(false);
    for (let turn = 0; turn < ids.length; turn++) {
      expect(state.phase).toBe("board");
      elfGo(state, now);
      expect(state.phase).toBe("picking");
      expect(currentTurn(state)!.elf!.seal).toHaveLength(64);
      playTurn(state, now);
      expect(state.phase).toBe("reveal");
      const t = currentTurn(state)!;
      expect(t.steps!.at(-1)!.kind).toBe("first");
      // Every human giver picked the giftee's 1st choice: 3 points each, and they beat or tie Tinsel.
      for (const id of ids.filter((id) => id !== t.gifteeId)) expect(t.points![id]).toBe(3);
      expect(t.humansWon).toBe(true);
      now += 10_000;
      onTimer(state, now); // reveal → scores
      expect(state.phase).toBe("scores");
      now += 10_000;
      onTimer(state, now); // scores → next turn or finale
    }
    expect(state.phase).toBe("finale");
    expect(state.humansVsElf.humans).toBe(4);
    expect(state.awards!.find((a) => a.id === "head-elf")).toBeTruthy();
    const card = buildWishCard(state, ids[0]!, "tok", undefined, now)!;
    expect(card.wants).toHaveLength(3);
    expect(card.wants[0]!.rank).toBe(1);
    expect(card.nopes).toHaveLength(1);
    expect(card.wants[0]!.guessedBy).toBe(3);
  });

  it("gives small groups two laps and adds helper elves", () => {
    const { state, ids } = party(2);
    startGame(state, 0);
    expect(state.order).toEqual([...ids, ...ids]);
    expect(state.seats.some((s) => s.id === ELF_IDS.sprig)).toBe(true);
    expect(state.seats.some((s) => s.id === ELF_IDS.holly)).toBe(false);
  });

  it("never waits for a disconnected giver", () => {
    const { state, ids } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const turn = currentTurn(state)!;
    const givers = ids.filter((id) => id !== turn.gifteeId);
    setConnected(state, givers[1]!, false);
    submitPick(state, givers[0]!, turn.board[0]!.id, 1);
    const [a, b, c] = turn.board.map((card) => card.id);
    submitRanking(state, turn.gifteeId, { first: a!, second: b!, third: c! }, 2);
    expect(state.phase).toBe("reveal");
  });

  it("gives a silent giftee one grace period, then skips the turn", () => {
    const { state } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    expect(state.timer.endsAt).toBe(LIMITS.pickingMs);
    onTimer(state, LIMITS.pickingMs);
    expect(state.phase).toBe("picking");
    expect(state.timer.kind).toBe("grace");
    onTimer(state, LIMITS.pickingMs + LIMITS.graceMs);
    expect(state.phase).toBe("scores");
    expect(currentTurn(state)!.skipped).toBe(true);
  });

  it("skips the turn when the host removes the giftee mid-turn", () => {
    const { state } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    removeSeat(state, currentTurn(state)!.gifteeId, 1);
    expect(currentTurn(state)!.skipped).toBe(true);
  });

  it("gives late joiners a giftee turn", () => {
    const { state } = party(4);
    startGame(state, 0);
    addHuman(state, { seatId: "late", tokenHash: "x", now: 5 });
    expect(state.order.at(-1)).toBe("late");
  });

  it("rejects bad rankings and picks", () => {
    const { state, ids } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const turn = currentTurn(state)!;
    const [a, b] = turn.board.map((card) => card.id);
    const giver = ids.find((id) => id !== turn.gifteeId)!;
    expect(() => submitRanking(state, turn.gifteeId, { first: a!, second: a!, third: b! }, 1)).toThrow(GameError);
    expect(() => submitRanking(state, turn.gifteeId, { first: a!, second: b!, third: "nope" }, 1)).toThrow(GameError);
    expect(() => submitRanking(state, giver, { first: a!, second: b!, third: a! }, 1)).toThrow(GameError);
    expect(() => submitPick(state, turn.gifteeId, a!, 1)).toThrow(GameError);
    expect(() => submitPick(state, giver, "nope", 1)).toThrow(GameError);
    submitPick(state, giver, a!, 1);
    expect(() => submitPick(state, giver, b!, 1)).toThrow(/sealed/);
  });

  it("limits a party to 8 humans", () => {
    const { state } = party(8);
    expect(() => addHuman(state, { seatId: "x", tokenHash: "x", now: 0 })).toThrow(/full/);
  });

  it("hides picks and rankings until the reveal", () => {
    const { state, ids } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const turn = currentTurn(state)!;
    const giver = ids.find((id) => id !== turn.gifteeId)!;
    submitPick(state, giver, turn.board[0]!.id, 1);
    const other = viewFor(state, { role: "player", seatId: turn.gifteeId }, 2);
    expect(other.turn!.reveal).toBeUndefined();
    expect(other.turn!.mine!.pick).toBeUndefined();
    expect(JSON.stringify(other)).not.toContain(`"picks"`);
    const mine = viewFor(state, { role: "player", seatId: giver }, 2);
    expect(mine.turn!.mine!.pick).toBe(turn.board[0]!.id);
    const tv = viewFor(state, { role: "tv" }, 2);
    expect(tv.turn!.elfSeal).toHaveLength(64);
    expect(JSON.stringify(tv)).not.toContain(turn.elf!.salt!);
  });

  it("sends each wish card's delete key only to its owner", () => {
    const { state, ids } = party(3);
    state.cards = { [ids[0]!]: "token-0", [ids[1]!]: "token-1" };
    state.cardKeys = { [ids[0]!]: "key-0", [ids[1]!]: "key-1" };
    const own = viewFor(state, { role: "player", seatId: ids[0]! }, 1);
    expect(own.you!.cardKey).toBe("key-0");
    expect(JSON.stringify(own)).not.toContain("key-1");
    expect(JSON.stringify(viewFor(state, { role: "tv" }, 1))).not.toContain("key-");
    expect(JSON.stringify(viewFor(state, { role: "player", seatId: ids[2]! }, 1))).not.toContain("key-");
  });

  it("only awards Beat-the-Elf to humans who strictly beat Tinsel", () => {
    const { state, ids } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const turn = currentTurn(state)!;
    const tinselPick = turn.picks[ELF_IDS.tinsel]!;
    const others = turn.board.map((c) => c.id).filter((id) => id !== tinselPick);
    const givers = ids.filter((id) => id !== turn.gifteeId);
    submitPick(state, givers[0]!, others[0]!, 1); // will be ranked 1st
    submitPick(state, givers[1]!, tinselPick, 1); // ties Tinsel
    submitRanking(state, turn.gifteeId, { first: others[0]!, second: tinselPick, third: others[1]! }, 2);
    expect(turn.elfBeaters).toEqual([givers[0]]);
    expect(state.scores[givers[0]!]).toBe(4);
    expect(state.scores[givers[1]!]).toBe(2);
    expect(state.scores[turn.gifteeId]).toBe(0);
  });
});

describe("awards", () => {
  it("spreads awards so one player doesn't take them all", () => {
    const { state, ids } = party(4);
    let now = 0;
    startGame(state, now);
    for (let turn = 0; turn < ids.length; turn++) {
      elfGo(state, now);
      const t = currentTurn(state)!;
      const [a, b, c, d] = t.board.map((card) => card.id);
      for (const id of ids) {
        if (id === t.gifteeId) continue;
        // h0 always nails it; everyone else misses.
        submitPick(state, id, id === "h0" ? a! : d!, now);
      }
      submitRanking(state, t.gifteeId, { first: a!, second: b!, third: c! }, now);
      now += 20_000;
      onTimer(state, now);
      now += 20_000;
      onTimer(state, now);
    }
    expect(state.phase).toBe("finale");
    const winners = state.awards!.map((a) => a.seatId);
    expect(new Set(winners).size).toBe(winners.length);
    expect(state.awards!.find((a) => a.id === "head-elf")!.seatId).toBe("h0");
  });
});

describe("solo game", () => {
  it("runs the 3-board 'Teach the elf' arc and ends with a wish card", () => {
    const state = createRoom({ code: "SOLO", mode: "solo", seed: 7, currency: "USD", region: "global", now: 0 });
    addHuman(state, { seatId: "me", tokenHash: "t", name: "Judge", now: 0 });
    expect(() => addHuman(state, { seatId: "two", tokenHash: "t", now: 0 })).toThrow(/full/);
    startGame(state, 0);
    expect(state.order).toEqual(["me", "me", ELF_IDS.nani]);
    for (let i = 0; i < 2; i++) {
      elfGo(state, 0);
      const turn = currentTurn(state)!;
      expect(Object.keys(turn.picks).sort()).toEqual([ELF_IDS.holly, ELF_IDS.sprig, ELF_IDS.tinsel].sort());
      const [a, b, c] = turn.board.map((card) => card.id);
      submitRanking(state, "me", { first: a!, second: b!, third: c! }, 1);
      expect(state.phase).toBe("reveal");
      expect(state.timer.endsAt).toBeUndefined(); // solo waits for "Next"
      advance(state, 2);
    }
    elfGo(state, 3);
    const nani = currentTurn(state)!;
    expect(nani.gifteeId).toBe(ELF_IDS.nani);
    expect(nani.ranking).toBeTruthy();
    expect(Object.keys(nani.picks)).toEqual([ELF_IDS.tinsel]);
    submitPick(state, "me", nani.ranking!.first, 4);
    expect(state.phase).toBe("reveal");
    expect(nani.points!["me"]).toBe(3);
    advance(state, 5);
    expect(state.phase).toBe("finale");
    const card = buildWishCard(state, "me", "tok", "Experiences over things.", 6)!;
    expect(card.wants.length).toBeGreaterThan(0);
    expect(card.elfRead).toBe("Experiences over things.");
  });
});

describe("restarts", () => {
  it("freezes timers in a snapshot and resumes them after a restore", () => {
    const { state } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const snap = snapshotOf(state, 10_000);
    expect(snap.timer.paused).toBe(true);
    expect(snap.timer.remainingMs).toBe(LIMITS.pickingMs - 10_000);
    const restored = restoreRoom(JSON.parse(JSON.stringify(snap)), "shutdown", 60_000);
    expect(restored.restartsSurvived).toBe(1);
    expect(restored.seats.filter((s) => s.kind === "human").every((s) => !s.connected)).toBe(true);
    resumeTimer(restored, 61_000);
    expect(restored.timer.endsAt).toBe(61_000 + LIMITS.pickingMs - 10_000);
    const drill = restoreRoom(JSON.parse(JSON.stringify(snap)), "drill", 60_000);
    expect(drill.restartsSurvived).toBe(0);
  });

  it("never resumes with less than five seconds", () => {
    const { state } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const snap = snapshotOf(state, LIMITS.pickingMs - 500);
    const restored = restoreRoom(snap, "shutdown", 0);
    resumeTimer(restored, 100);
    expect(restored.timer.endsAt).toBe(5_100);
  });
});

describe("elf ranking validation", () => {
  const board = [{ id: "a" }, { id: "b" }, { id: "c" }].map((c) => ({ ...c, name: c.id, slot: "practical" as const, icon: "Gift", tags: [] }));
  it("keeps unique ids that are on the board", () => {
    expect(validateElfRanking(board, ["a", "a", "zz", "b", "c"])).toEqual(["a", "b", "c"]);
    expect(validateElfRanking(board, ["zz"])).toBeUndefined();
    expect(validateElfRanking(board, "a")).toBeUndefined();
  });
});

describe("waitingFor", () => {
  it("lists connected humans who haven't acted, plus the giftee", () => {
    const { state, ids } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const giftee = currentTurn(state)!.gifteeId;
    setConnected(state, giftee, false);
    expect(waitingFor(state).sort()).toEqual([...ids].sort());
  });
});

// Bugs found in the audit before judging, each with the test that keeps it fixed.
describe("audit fixes", () => {
  it("keeps a solo player's board open when their phone drops (Nani's board included)", () => {
    const state = createRoom({ code: "SOLO01", mode: "solo", seed: 7, currency: "INR", region: "IN", now: 0 });
    addHuman(state, { seatId: "me", tokenHash: "t", name: "Me", now: 0 });
    startGame(state, 0);
    for (let i = 0; i < 2; i++) {
      elfGo(state, 0);
      const [a, b, c] = currentTurn(state)!.board.map((card) => card.id);
      submitRanking(state, "me", { first: a!, second: b!, third: c! }, 1);
      advance(state, 2);
    }
    elfGo(state, 3);
    expect(currentTurn(state)!.gifteeId).toBe(ELF_IDS.nani);
    setConnected(state, "me", false);
    recheckPicking(state, 4);
    expect(state.phase).toBe("picking");
  });

  it("remembers kinds of gift, not card ids, so the next board doesn't repeat them", () => {
    const { state } = party(3);
    startGame(state, 0);
    const board = currentTurn(state)!.board;
    expect(state.usedSubs).toEqual(board.map((card) => getItem(card.id)!.sub));
  });

  it("never shows a read about one gift next to a seal on another", () => {
    let mismatches = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const state = createRoom({ code: "ABCD", mode: "party", seed, currency: "INR", region: "IN", now: 0 });
      for (let i = 0; i < 3; i++) addHuman(state, { seatId: `h${i}`, tokenHash: `t${i}`, name: `P${i}`, now: 0 });
      startGame(state, 0);
      const decision = heuristicDecision(state);
      applyElfDecision(state, decision, seal, 0);
      const elf = currentTurn(state)!.elf!;
      if (elf.pick !== decision.ranking[0]) {
        mismatches += 1;
        expect(elf.read).toBe(OFF_NOTES_READ);
      } else {
        expect(elf.read).toBe(decision.read.slice(0, 140));
      }
    }
    // The handicap does play another gift sometimes, so the check above ran.
    expect(mismatches).toBeGreaterThan(0);
  });

  it("gives no awards to a player who was removed", () => {
    const { state, ids } = party(3);
    let now = 0;
    startGame(state, now);
    elfGo(state, now);
    playTurn(state, now);
    // h1 scored on turn one, then the host removes them.
    removeSeat(state, ids[1]!, now);
    while (state.phase !== "finale") {
      now += 10_000;
      if (state.phase === "board") {
        elfGo(state, now);
        const turn = currentTurn(state)!;
        const [first, second, third] = turn.board.map((card) => card.id);
        for (const id of ids.filter((id) => id !== turn.gifteeId && id !== ids[1])) submitPick(state, id, first!, now);
        submitRanking(state, turn.gifteeId, { first: first!, second: second!, third: third! }, now);
      } else onTimer(state, now);
    }
    expect(state.awards!.length).toBeGreaterThan(0);
    expect(state.awards!.some((a) => a.seatId === ids[1])).toBe(false);
  });

  it("skips the turn at once when the giftee is removed while Tinsel is still choosing", () => {
    const { state } = party(3);
    startGame(state, 0);
    expect(state.phase).toBe("board");
    removeSeat(state, currentTurn(state)!.gifteeId, 1);
    expect(state.phase).toBe("scores");
    expect(currentTurn(state)!.skipped).toBe(true);
  });

  it("brings a put-away room back quietly: no restart banner, no restart counted", () => {
    const { state } = party(3);
    startGame(state, 0);
    elfGo(state, 0);
    const back = restoreRoom(snapshotOf(state, 1_000), "checkpoint", 2_000);
    expect(back.restored).toBeUndefined();
    expect(back.restartsSurvived).toBe(state.restartsSurvived);
    const restarted = restoreRoom(snapshotOf(state, 1_000), "shutdown", 2_000);
    expect(restarted.restored?.reason).toBe("shutdown");
    expect(restarted.restartsSurvived).toBe(state.restartsSurvived + 1);
  });
});
