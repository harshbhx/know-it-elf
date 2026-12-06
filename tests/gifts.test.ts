import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addHuman, advance, applyElfDecision, createRoom, currentTurn, heuristicDecision, onTimer, restoreRoom, snapshotOf, startGame, submitPick, submitRanking } from "../shared/engine.ts";
import { flushGifts, mostWanted, resetGiftsForTests, tallyRevealedTurn } from "../netlify/server/gifts.ts";
import { keys, memoryKV, setKV } from "../netlify/server/store.ts";
import type { RoomState } from "../shared/types.ts";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const seal = { salt: "salt", hash: sha };

function partyAtReveal(): RoomState {
  const state = createRoom({ code: "GIFT", mode: "party", seed: 3, currency: "INR", region: "IN", now: 0 });
  for (let i = 0; i < 3; i++) addHuman(state, { seatId: `h${i}`, tokenHash: `t${i}`, name: `P${i}`, now: 0 });
  startGame(state, 0);
  applyElfDecision(state, heuristicDecision(state), seal, 0);
  const turn = currentTurn(state)!;
  const [a, b, c, d] = turn.board.map((card) => card.id);
  for (const seat of state.seats.filter((s) => s.kind === "human" && s.id !== turn.gifteeId)) submitPick(state, seat.id, a!, 1);
  submitRanking(state, turn.gifteeId, { first: a!, second: b!, third: c!, coal: d! }, 1);
  expect(state.phase).toBe("reveal");
  return state;
}

describe("most-wanted tallies", () => {
  beforeEach(() => {
    setKV(memoryKV());
    resetGiftsForTests();
  });
  afterEach(() => {
    setKV(undefined);
    resetGiftsForTests();
  });

  it("counts a revealed board once, even when the reveal is broadcast again", async () => {
    const state = partyAtReveal();
    const turn = currentTurn(state)!;
    expect(tallyRevealedTurn(state)).toBe(true);
    expect(tallyRevealedTurn(state)).toBe(false);
    const result = await mostWanted();
    expect(result.boards).toBe(1);
    const top = result.wanted.find((w) => w.id === turn.ranking!.first)!;
    expect(top).toMatchObject({ shown: 1, first: 1, top3: 1 });
    expect(result.coal.map((c) => c.id)).toEqual([turn.ranking!.coal]);
    // Gifts that were only on the board are not "wanted".
    expect(result.wanted.find((w) => w.id === turn.board[4]!.id)).toBeUndefined();
  });

  it("never counts a board twice across a restart", () => {
    const state = partyAtReveal();
    expect(tallyRevealedTurn(state)).toBe(true);
    const restored = restoreRoom(snapshotOf(state, 2), "shutdown", 3);
    expect(tallyRevealedTurn(restored)).toBe(false);
  });

  it("skips Nani's scripted ranking in solo games", () => {
    const state = createRoom({ code: "SOLO", mode: "solo", seed: 7, currency: "USD", region: "global", now: 0 });
    addHuman(state, { seatId: "me", tokenHash: "t", name: "Judge", now: 0 });
    startGame(state, 0);
    for (let i = 0; i < 2; i++) {
      applyElfDecision(state, heuristicDecision(state), seal, 0);
      const [a, b, c] = currentTurn(state)!.board.map((card) => card.id);
      submitRanking(state, "me", { first: a!, second: b!, third: c! }, 1);
      expect(tallyRevealedTurn(state)).toBe(true);
      advance(state, 2);
    }
    applyElfDecision(state, heuristicDecision(state), seal, 3);
    const nani = currentTurn(state)!;
    submitPick(state, "me", nani.ranking!.first, 4);
    expect(state.phase).toBe("reveal");
    expect(tallyRevealedTurn(state)).toBe(false);
  });

  it("writes the counts to Blobs and adds to what another instance wrote", async () => {
    const kv = memoryKV();
    setKV(kv);
    await kv.setJSON(keys.gifts(), { __boards: { shown: 5, first: 0, top3: 0, coal: 0 }, w05: { shown: 5, first: 4, top3: 5, coal: 0 } });
    const state = partyAtReveal();
    tallyRevealedTurn(state);
    await flushGifts();
    const stored = await kv.getJSON<Record<string, { shown: number }>>(keys.gifts());
    expect(stored!.__boards!.shown).toBe(6);
    expect(stored!.w05!.shown).toBeGreaterThanOrEqual(5);
  });

  it("does not tally before the reveal", () => {
    const state = createRoom({ code: "EARLY", mode: "party", seed: 3, currency: "INR", region: "IN", now: 0 });
    for (let i = 0; i < 3; i++) addHuman(state, { seatId: `h${i}`, tokenHash: `t${i}`, name: `P${i}`, now: 0 });
    startGame(state, 0);
    expect(tallyRevealedTurn(state)).toBe(false);
    applyElfDecision(state, heuristicDecision(state), seal, 0);
    expect(tallyRevealedTurn(state)).toBe(false);
    onTimer(state, 1);
  });
});
