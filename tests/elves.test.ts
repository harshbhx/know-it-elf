import { describe, expect, it } from "vitest";
import { calibratedPick, emptyNotebook, learn, tagsFromLine, tinselHeuristic, sprigPick, hollyPick, describe as describeNotebook } from "../shared/elves.ts";
import { cleanLine, cleanName, isBlocked } from "../shared/names.ts";
import { soloBoard } from "../shared/deck.ts";

describe("names and lines", () => {
  it("blocks abuse without blocking ordinary names", () => {
    expect(isBlocked("f*u*c*k")).toBe(true); // symbols are stripped before matching
    expect(isBlocked("fuuck")).toBe(false);
    expect(isBlocked("FuCk you")).toBe(true);
    expect(isBlocked("sh1t")).toBe(true);
    expect(isBlocked("mc")).toBe(true);
    expect(isBlocked("Gandhi")).toBe(false);
    expect(isBlocked("Skill issue")).toBe(false);
    expect(isBlocked("Essex")).toBe(false);
    expect(isBlocked("Grape")).toBe(false);
  });

  it("cleans names and lines", () => {
    expect(cleanName("  Harsh  ")).toBe("Harsh");
    expect(cleanName("A very very long name indeed")).toHaveLength(14);
    expect(cleanName("<script>")).toBe("script");
    expect(cleanName("www.spam.com")).toBeUndefined();
    expect(cleanName("98765 43210")).toBeUndefined();
    expect(cleanLine("training for a marathon")).toBe("training for a marathon");
    expect(cleanLine("x".repeat(80))).toHaveLength(40);
    expect(cleanLine("")).toBeUndefined();
  });
});

describe("elves", () => {
  const board = soloBoard(0);

  it("reads tags from a line", () => {
    expect(tagsFromLine("training for a marathon")).toContain("fitness");
    expect(tagsFromLine("72, walks every morning, hates clutter")).toEqual(expect.arrayContaining(["outdoors", "anti-clutter"]));
  });

  it("guesses practical when cold", () => {
    const { ranking, read } = tinselHeuristic(board, { cold: true }, 1, 0);
    expect(board.find((c) => c.id === ranking[0])!.slot).toBe("practical");
    expect(read).toMatch(/practical/);
  });

  it("learns from a revealed ranking", () => {
    const person = emptyNotebook();
    const group = emptyNotebook();
    const exp = board.find((c) => c.slot === "experience")!;
    const wild = board.find((c) => c.slot === "wildcard")!;
    const treat = board.find((c) => c.slot === "treat")!;
    const practical = board.find((c) => c.slot === "practical")!;
    learn(person, group, board, { first: exp.id, second: wild.id, third: treat.id, coal: practical.id });
    expect(person.slots.experience).toBe(3);
    expect(person.slots.practical).toBe(-3);
    expect(describeNotebook(person, group)[0]).toMatch(/experiences/);
    const board2 = soloBoard(1);
    const { ranking } = tinselHeuristic(board2, { person, group }, 1, 1);
    expect(["experience", "wildcard"]).toContain(board2.find((c) => c.id === ranking[0])!.slot);
  });

  it("follows the line when it matches a card", () => {
    const { ranking, read } = tinselHeuristic(board, { line: "training for a marathon" }, 3, 1);
    expect(board.find((c) => c.id === ranking[0])!.tags).toContain("fitness");
    expect(read).toMatch(/marathon/);
  });

  it("gives Sprig and Holly stable picks", () => {
    expect(sprigPick(board, 5, 1)).toBe(sprigPick(board, 5, 1));
    expect(board.map((c) => c.id)).toContain(hollyPick(board, 5, 1));
  });

  it("handicaps Tinsel after two wins and sharpens after two losses", () => {
    expect(calibratedPick(["a", "b"], [], 1, 1).p).toBe(0.6);
    expect(calibratedPick(["a", "b"], ["elf", "elf"], 1, 1).p).toBe(0.3);
    expect(calibratedPick(["a", "b"], ["humans", "humans"], 1, 1).p).toBe(0.85);
  });

  it("lands between 50% and 70% top picks over many turns", () => {
    let top = 0;
    for (let t = 0; t < 2000; t++) if (calibratedPick(["a", "b"], [], 99, t).pick === "a") top++;
    expect(top / 2000).toBeGreaterThan(0.5);
    expect(top / 2000).toBeLessThan(0.7);
  });
});
