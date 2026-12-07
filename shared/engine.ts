// The game engine: pure functions over RoomState. No I/O, no timers.
// The server owns sockets, timers and the AI; it calls these functions and
// re-schedules whatever `state.timer` says after every change.
import { NANI, bandLabel, buildBoard, getItem, soloBoard } from "./deck.ts";
import { NANI_RANKING } from "./nani.ts";
import {
  ARCHETYPES,
  archetypeFor,
  calibratedPick,
  describe,
  emptyNotebook,
  hollyPick,
  learn,
  sprigPick,
  tinselHeuristic,
  type ElfContext,
} from "./elves.ts";
import { generateName, cleanLine, cleanName } from "./names.ts";
import type {
  Award,
  Card,
  Currency,
  Ranking,
  Region,
  RevealStep,
  RoomState,
  Seat,
  SeatKind,
  Tier,
  Turn,
  ViewState,
  ViewTurn,
  WishCard,
} from "./types.ts";

export const LIMITS = {
  maxHumans: 8,
  pickingMs: 30_000,
  graceMs: 15_000,
  revealStepMs: 1_600,
  revealTailMs: 2_800,
  scoresMs: 6_000,
} as const;

export const ELF_IDS = { tinsel: "elf-tinsel", sprig: "elf-sprig", holly: "elf-holly", nani: "nani" } as const;

export class GameError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface CreateOptions {
  code: string;
  mode: "party" | "solo";
  seed: number;
  currency: Currency;
  region: Region;
  tier?: Tier;
  now: number;
}

export function createRoom(options: CreateOptions): RoomState {
  return {
    v: 1,
    code: options.code,
    mode: options.mode,
    phase: "lobby",
    createdAt: options.now,
    seed: options.seed >>> 0,
    currency: options.currency,
    tier: options.tier ?? 2,
    region: options.region,
    seats: [],
    order: [],
    turnIndex: -1,
    turns: [],
    scores: {},
    humansVsElf: { humans: 0, elf: 0 },
    notebook: {},
    group: emptyNotebook(),
    timer: { paused: false },
    phaseStartedAt: options.now,
    cards: {},
    usedSubs: [],
    restartsSurvived: 0,
    auth: {},
    left: [],
    graceUsed: false,
    lastActivityAt: options.now,
  };
}

// ── Seats ───────────────────────────────────────────────────────────────

export function humans(state: RoomState): Seat[] {
  return state.seats.filter((seat) => seat.kind === "human" && !state.left.includes(seat.id));
}

export function seat(state: RoomState, seatId: string): Seat | undefined {
  return state.seats.find((s) => s.id === seatId);
}

function uniqueName(state: RoomState, wanted: string | undefined, salt: string): string {
  const taken = new Set(state.seats.map((s) => s.name.toLowerCase()));
  const clean = cleanName(wanted);
  if (clean && !taken.has(clean.toLowerCase())) return clean;
  for (let i = 0; i < 20; i++) {
    const name = generateName(state.seed, `${salt}:${i}`);
    if (!taken.has(name.toLowerCase())) return name;
  }
  return `Elf ${state.seats.length + 1}`;
}

export function addHuman(
  state: RoomState,
  input: { seatId: string; tokenHash: string; name?: string; line?: string; now: number },
): Seat {
  if (state.phase === "finale") throw new GameError("game-over", "This game has finished. Start a new one!");
  if (humans(state).length >= (state.mode === "solo" ? 1 : LIMITS.maxHumans)) {
    throw new GameError("room-full", "This room is full (8 players).");
  }
  const s: Seat = {
    id: input.seatId,
    name: uniqueName(state, input.name, input.seatId),
    kind: "human",
    line: cleanLine(input.line),
    connected: true,
    joinedAt: input.now,
  };
  state.seats.push(s);
  state.auth[s.id] = input.tokenHash;
  state.scores[s.id] = 0;
  state.notebook[s.id] = emptyNotebook();
  // Late joiners get a giftee turn at the end of the order.
  if (state.phase !== "lobby" && state.mode === "party") state.order.push(s.id);
  touch(state, input.now);
  return s;
}

export function setLine(state: RoomState, seatId: string, text: string): void {
  const s = seat(state, seatId);
  if (!s || s.kind !== "human") throw new GameError("no-seat", "Unknown player.");
  s.line = cleanLine(text);
}

export function setConnected(state: RoomState, seatId: string, connected: boolean): void {
  const s = seat(state, seatId);
  if (s) s.connected = connected;
}

export function removeSeat(state: RoomState, seatId: string, now: number): void {
  const s = seat(state, seatId);
  if (!s || s.kind !== "human") throw new GameError("no-seat", "Unknown player.");
  delete state.auth[seatId];
  if (state.phase === "lobby") {
    state.seats = state.seats.filter((x) => x.id !== seatId);
    delete state.scores[seatId];
    delete state.notebook[seatId];
    return;
  }
  if (!state.left.includes(seatId)) state.left.push(seatId);
  s.connected = false;
  // Drop their future giftee turns.
  state.order = state.order.filter((id, index) => id !== seatId || index <= state.turnIndex);
  const turn = currentTurn(state);
  if (turn && state.phase === "picking") {
    if (turn.gifteeId === seatId) skipTurn(state, now);
    else maybeFinishPicking(state, now);
  } else if (turn && state.phase === "board" && turn.gifteeId === seatId) {
    // Tinsel was still choosing for someone who has gone: don't hold everyone for 45 s.
    skipTurn(state, now);
  }
}

function addElf(state: RoomState, id: string, kind: SeatKind, name: string, now: number, line?: string): void {
  if (state.seats.some((s) => s.id === id)) return;
  state.seats.push({ id, name, kind, connected: true, joinedAt: now, line });
  state.scores[id] = 0;
}

// ── Game flow ───────────────────────────────────────────────────────────

export function startGame(state: RoomState, now: number): void {
  if (state.phase !== "lobby") throw new GameError("already-started", "The game has already started.");
  const people = humans(state);
  if (people.length === 0) throw new GameError("no-players", "Nobody has joined yet.");
  addElf(state, ELF_IDS.tinsel, "tinsel", "Tinsel", now);
  if (state.mode === "solo") {
    addElf(state, ELF_IDS.sprig, "sprig", "Sprig", now);
    addElf(state, ELF_IDS.holly, "holly", "Holly", now);
    addElf(state, ELF_IDS.nani, "nani", NANI.name, now, NANI.line);
    const me = people[0]!.id;
    state.order = [me, me, ELF_IDS.nani];
  } else {
    // At least three guessers on every turn: humans minus the giftee, plus elves.
    if (people.length < 3) addElf(state, ELF_IDS.sprig, "sprig", "Sprig", now);
    if (people.length < 2) addElf(state, ELF_IDS.holly, "holly", "Holly", now);
    const ids = people.map((p) => p.id);
    // Small groups play two laps so Tinsel gets to learn each person.
    state.order = people.length <= 3 ? [...ids, ...ids] : ids;
  }
  beginTurn(state, 0, now);
}

export function currentTurn(state: RoomState): Turn | undefined {
  return state.turns[state.turnIndex];
}

function beginTurn(state: RoomState, index: number, now: number): void {
  const gifteeId = state.order[index];
  if (!gifteeId) {
    finale(state, now);
    return;
  }
  let board: Card[];
  if (state.mode === "solo") {
    board = soloBoard(index);
  } else {
    board = buildBoard({
      seed: state.seed,
      turnIndex: index,
      tier: state.tier,
      region: state.region,
      avoidSubs: state.usedSubs.slice(-24),
    });
  }
  const turn: Turn = { index, gifteeId, board, picks: {}, locked: [] };
  if (gifteeId === ELF_IDS.nani) {
    turn.ranking = { ...NANI_RANKING };
    turn.locked.push(ELF_IDS.nani);
  }
  state.turns[index] = turn;
  state.turnIndex = index;
  state.graceUsed = false;
  // Remember kinds of gift ("drinkware"), not ids: the next board avoids repeating them.
  state.usedSubs.push(...board.map((card) => getItem(card.id)?.sub ?? card.id));
  setPhase(state, "board", now);
  state.timer = { paused: false };
}

/** What Tinsel may know when guessing for the current giftee. */
export function elfContext(state: RoomState): ElfContext & { board: Card[]; gifteeName: string; cold: boolean } {
  const turn = currentTurn(state);
  if (!turn) throw new GameError("no-turn", "No turn in progress.");
  const giftee = seat(state, turn.gifteeId);
  // Solo board 1 is deliberately cold, so the judge can watch Tinsel learn.
  const cold = state.mode === "solo" ? turn.index === 0 : turn.index === 0;
  return {
    board: turn.board,
    gifteeName: giftee?.kind === "nani" ? "Nani" : "Player",
    person: state.notebook[turn.gifteeId],
    group: state.group,
    line: giftee?.line,
    cold,
  };
}

/** Lines shown in "Tinsel's notebook" for the current giftee. */
export function notebookLines(state: RoomState): string[] {
  const turn = currentTurn(state);
  if (!turn) return [];
  const giftee = seat(state, turn.gifteeId);
  return describe(state.notebook[turn.gifteeId], state.group, giftee?.line);
}

export interface ElfDecision {
  ranking: string[];
  read: string;
  source: "ai" | "heuristic";
}

/** Heuristic decision used when the AI is off, slow or wrong. */
export function heuristicDecision(state: RoomState): ElfDecision {
  const ctx = elfContext(state);
  const turn = currentTurn(state)!;
  const { ranking, read } = tinselHeuristic(ctx.board, ctx, state.seed, turn.index);
  return { ranking, read, source: "heuristic" };
}

/** Validates an AI ranking against the board; returns undefined if unusable. */
export function validateElfRanking(board: Card[], ranking: unknown): string[] | undefined {
  if (!Array.isArray(ranking)) return undefined;
  const ids = new Set(board.map((card) => card.id));
  const out: string[] = [];
  for (const id of ranking) {
    if (typeof id === "string" && ids.has(id) && !out.includes(id)) out.push(id);
  }
  return out.length >= 2 ? out.slice(0, 3) : undefined;
}

/**
 * Seals Tinsel's guess (the hash is shown before anyone's pick is revealed),
 * lets Sprig and Holly pick, and opens the picking phase.
 */
export function applyElfDecision(
  state: RoomState,
  decision: ElfDecision,
  seal: { salt: string; hash: (text: string) => string },
  now: number,
): void {
  const turn = currentTurn(state);
  if (!turn || state.phase !== "board") throw new GameError("bad-phase", "Not waiting for the elf.");
  const ranking = validateElfRanking(turn.board, decision.ranking) ?? heuristicDecision(state).ranking;
  let pickId: string;
  if (state.mode === "party") {
    const recent = state.turns
      .slice(0, turn.index)
      .filter((t) => t.humansWon !== undefined)
      .map((t): "humans" | "elf" => (t.humansWon ? "humans" : "elf"));
    pickId = calibratedPick(ranking, recent, state.seed, turn.index).pick;
  } else {
    pickId = ranking[0]!;
  }
  turn.elf = {
    seal: seal.hash(`${pickId}:${seal.salt}`),
    pick: pickId,
    salt: seal.salt,
    // The read explains the elf's own #1. When the party handicap sealed another gift,
    // that read would name the wrong one next to the seal, so say what happened instead.
    read: (pickId === ranking[0] ? decision.read : OFF_NOTES_READ).slice(0, 140),
    source: decision.source,
  };
  if (turn.gifteeId !== ELF_IDS.tinsel) {
    turn.picks[ELF_IDS.tinsel] = pickId;
    turn.locked.push(ELF_IDS.tinsel);
  }
  // Sprig and Holly only guess for humans (in solo they sit out Nani's turn).
  const helpersPlay = !(state.mode === "solo" && turn.gifteeId === ELF_IDS.nani);
  if (helpersPlay && seat(state, ELF_IDS.sprig)) {
    turn.picks[ELF_IDS.sprig] = sprigPick(turn.board, state.seed, turn.index);
    turn.locked.push(ELF_IDS.sprig);
  }
  if (helpersPlay && seat(state, ELF_IDS.holly)) {
    turn.picks[ELF_IDS.holly] = hollyPick(turn.board, state.seed, turn.index);
    turn.locked.push(ELF_IDS.holly);
  }
  setPhase(state, "picking", now);
  state.timer = state.mode === "solo" ? { paused: false } : { paused: false, endsAt: now + LIMITS.pickingMs, kind: "picking" };
  maybeFinishPicking(state, now);
}

function onBoard(turn: Turn, id: string | undefined): boolean {
  return !!id && turn.board.some((card) => card.id === id);
}

export function submitRanking(state: RoomState, seatId: string, ranking: Ranking, now: number): void {
  const turn = currentTurn(state);
  if (!turn || state.phase !== "picking") throw new GameError("bad-phase", "You can't rank right now.");
  if (turn.gifteeId !== seatId) throw new GameError("not-giftee", "Only this turn's giftee ranks the gifts.");
  if (turn.locked.includes(seatId)) throw new GameError("locked", "Your ranking is already sealed.");
  const { first, second, third, coal } = ranking;
  const ranked = [first, second, third];
  if (!ranked.every((id) => onBoard(turn, id)) || new Set(ranked).size !== 3) {
    throw new GameError("bad-ranking", "Pick three different gifts from this board.");
  }
  if (coal !== undefined && (!onBoard(turn, coal) || ranked.includes(coal))) {
    throw new GameError("bad-coal", "Coal must be a different gift from your top three.");
  }
  turn.ranking = { first, second, third, ...(coal ? { coal } : {}) };
  turn.locked.push(seatId);
  touch(state, now);
  maybeFinishPicking(state, now);
}

export function submitPick(state: RoomState, seatId: string, cardId: string, now: number): void {
  const turn = currentTurn(state);
  if (!turn || state.phase !== "picking") throw new GameError("bad-phase", "You can't pick right now.");
  if (turn.gifteeId === seatId) throw new GameError("is-giftee", "It's your turn: rank the gifts instead.");
  const s = seat(state, seatId);
  if (!s || s.kind !== "human" || state.left.includes(seatId)) throw new GameError("no-seat", "Unknown player.");
  if (turn.locked.includes(seatId)) throw new GameError("locked", "Your envelope is already sealed.");
  if (!onBoard(turn, cardId)) throw new GameError("bad-pick", "That gift isn't on this board.");
  turn.picks[seatId] = cardId;
  turn.locked.push(seatId);
  touch(state, now);
  maybeFinishPicking(state, now);
}

/** Humans who still have to act this turn (connected ones only; we never wait for the disconnected). */
export function waitingFor(state: RoomState): string[] {
  const turn = currentTurn(state);
  if (!turn || state.phase !== "picking") return [];
  return humans(state)
    .filter((h) => !turn.locked.includes(h.id))
    .filter((h) => h.connected || h.id === turn.gifteeId)
    .map((h) => h.id);
}

/** Re-checks whether picking can end (after a disconnect, for example). */
export function recheckPicking(state: RoomState, now: number): void {
  maybeFinishPicking(state, now);
}

function maybeFinishPicking(state: RoomState, now: number): void {
  const turn = currentTurn(state);
  if (!turn || state.phase !== "picking") return;
  const gifteeReady = !!turn.ranking;
  const humanGivers = humans(state).filter((h) => h.id !== turn.gifteeId);
  // In a party nobody waits for a phone that dropped; in solo the only giver is the player, so their board waits.
  const giversDone = humanGivers.every((h) => turn.locked.includes(h.id) || (state.mode === "party" && !h.connected));
  if (gifteeReady && giversDone) finishPicking(state, now);
}

export function skipTurn(state: RoomState, now: number): void {
  const turn = currentTurn(state);
  if (!turn) return;
  turn.skipped = true;
  setPhase(state, "scores", now);
  state.timer = { paused: false, endsAt: now + 3_000, kind: "scores" };
}

/** Tinsel's line when the handicap made it seal something other than its own #1. */
export const OFF_NOTES_READ = "Went against my own notes on this one. Call it elf intuition.";

const POINTS = { first: 3, second: 2, third: 1 } as const;

export function pointsFor(ranking: Ranking, cardId: string | undefined): number {
  if (!cardId) return 0;
  if (cardId === ranking.first) return POINTS.first;
  if (cardId === ranking.second) return POINTS.second;
  if (cardId === ranking.third) return POINTS.third;
  if (cardId === ranking.coal) return -1;
  return 0;
}

export function buildSteps(turn: Turn): RevealStep[] {
  const ranking = turn.ranking!;
  const pickersOf = (ids: string[]) =>
    Object.entries(turn.picks)
      .filter(([, card]) => ids.includes(card))
      .map(([seatId]) => seatId);
  const steps: RevealStep[] = [];
  if (ranking.coal) steps.push({ kind: "coal", cardIds: [ranking.coal], pickers: pickersOf([ranking.coal]), points: -1 });
  const ranked = [ranking.first, ranking.second, ranking.third, ranking.coal].filter(Boolean) as string[];
  const missed = [...new Set(Object.values(turn.picks).filter((card) => !ranked.includes(card)))];
  if (missed.length > 0) steps.push({ kind: "miss", cardIds: missed, pickers: pickersOf(missed), points: 0 });
  steps.push({ kind: "third", cardIds: [ranking.third], pickers: pickersOf([ranking.third]), points: 1 });
  steps.push({ kind: "second", cardIds: [ranking.second], pickers: pickersOf([ranking.second]), points: 2 });
  steps.push({ kind: "first", cardIds: [ranking.first], pickers: pickersOf([ranking.first]), points: 3 });
  return steps;
}

export function finishPicking(state: RoomState, now: number): void {
  const turn = currentTurn(state);
  if (!turn || state.phase !== "picking") return;
  if (!turn.ranking) {
    // The giftee never ranked: one grace period, then skip.
    if (!state.graceUsed) {
      state.graceUsed = true;
      state.timer = { paused: false, endsAt: now + LIMITS.graceMs, kind: "grace" };
      return;
    }
    skipTurn(state, now);
    return;
  }
  const points: Record<string, number> = {};
  for (const [giver, card] of Object.entries(turn.picks)) points[giver] = pointsFor(turn.ranking, card);
  const tinselPts = points[ELF_IDS.tinsel];
  const humanGivers = Object.keys(turn.picks).filter((id) => seat(state, id)?.kind === "human");
  const beaters =
    tinselPts === undefined ? [] : humanGivers.filter((id) => (points[id] ?? 0) > tinselPts);
  turn.points = points;
  turn.elfBeaters = beaters;
  if (humanGivers.length > 0 && tinselPts !== undefined) {
    const best = Math.max(...humanGivers.map((id) => points[id] ?? 0));
    turn.humansWon = best >= tinselPts;
    if (turn.humansWon) state.humansVsElf.humans += 1;
    else state.humansVsElf.elf += 1;
  }
  for (const [id, pts] of Object.entries(points)) state.scores[id] = (state.scores[id] ?? 0) + pts;
  for (const id of beaters) state.scores[id] = (state.scores[id] ?? 0) + 1;
  turn.steps = buildSteps(turn);
  // Tinsel only learns once the ranking is revealed.
  const person = state.notebook[turn.gifteeId] ?? (state.notebook[turn.gifteeId] = emptyNotebook());
  learn(person, state.group, turn.board, turn.ranking);
  setPhase(state, "reveal", now);
  const revealMs = turn.steps.length * LIMITS.revealStepMs + LIMITS.revealTailMs;
  state.timer = state.mode === "solo" ? { paused: false } : { paused: false, endsAt: now + revealMs, kind: "reveal" };
}

/** Moves on from reveal/scores. Called by timers, by the host's "Next" and by the solo player. */
export function advance(state: RoomState, now: number): void {
  if (state.phase === "reveal") {
    if (state.mode === "party") {
      setPhase(state, "scores", now);
      state.timer = { paused: false, endsAt: now + LIMITS.scoresMs, kind: "scores" };
      return;
    }
    beginTurn(state, state.turnIndex + 1, now);
    return;
  }
  if (state.phase === "scores") {
    beginTurn(state, state.turnIndex + 1, now);
  }
}

/** Timer fired. */
export function onTimer(state: RoomState, now: number): void {
  const kind = state.timer.kind;
  state.timer = { paused: false };
  if ((kind === "picking" || kind === "grace") && state.phase === "picking") finishPicking(state, now);
  else if (kind === "reveal" && state.phase === "reveal") advance(state, now);
  else if (kind === "scores" && state.phase === "scores") advance(state, now);
}

export function pauseTimer(state: RoomState, now: number): void {
  if (state.timer.endsAt !== undefined && !state.timer.paused) {
    state.timer = {
      paused: true,
      remainingMs: Math.max(0, state.timer.endsAt - now),
      kind: state.timer.kind,
    };
  }
}

export function resumeTimer(state: RoomState, now: number): void {
  if (state.timer.paused && state.timer.remainingMs !== undefined) {
    state.timer = {
      paused: false,
      // Never resume with less than 5 s: people need a moment after a reconnect.
      endsAt: now + Math.max(state.timer.remainingMs, 5_000),
      kind: state.timer.kind,
    };
  } else if (state.timer.paused) {
    state.timer = { ...state.timer, paused: false };
  }
}

function setPhase(state: RoomState, phase: RoomState["phase"], now: number): void {
  state.phase = phase;
  state.phaseStartedAt = now;
  touch(state, now);
}

function touch(state: RoomState, now: number): void {
  state.lastActivityAt = now;
}

// ── Finale ──────────────────────────────────────────────────────────────

function finale(state: RoomState, now: number): void {
  state.awards = computeAwards(state);
  setPhase(state, "finale", now);
  state.timer = { paused: false };
}

export function computeAwards(state: RoomState): Award[] {
  const people = state.seats.filter((s) => s.kind === "human" && !state.left.includes(s.id));
  if (people.length === 0) return [];
  const played = state.turns.filter((t) => !t.skipped && t.points);
  const firsts = new Map<string, number>();
  const slays = new Map<string, number>();
  const hitRate = new Map<string, number>();
  for (const turn of played) {
    for (const [giver, card] of Object.entries(turn.picks)) {
      if (card === turn.ranking?.first) firsts.set(giver, (firsts.get(giver) ?? 0) + 1);
    }
    for (const id of turn.elfBeaters ?? []) slays.set(id, (slays.get(id) ?? 0) + 1);
  }
  for (const p of people) {
    let hits = 0;
    let total = 0;
    for (const t of played.filter((x) => x.gifteeId === p.id)) {
      const ranked = [t.ranking!.first, t.ranking!.second, t.ranking!.third];
      for (const [giver, card] of Object.entries(t.picks)) {
        if (giver === t.gifteeId) continue;
        total += 1;
        if (ranked.includes(card)) hits += 1;
      }
    }
    if (total > 0) hitRate.set(p.id, hits / total);
  }
  const totals = new Map(people.map((p) => [p.id, state.scores[p.id] ?? 0]));

  // Spread the awards around: each goes to the best candidate who doesn't have one yet.
  const awarded = new Set<string>();
  const awards: Award[] = [];
  const give = (
    id: Award["id"],
    title: string,
    values: Map<string, number>,
    detail: (value: number) => string,
    options: { lowest?: boolean; min?: number } = {},
  ) => {
    const ranked = people
      .filter((p) => values.has(p.id) && (options.min === undefined || (values.get(p.id) ?? 0) >= options.min))
      .sort((a, b) => (options.lowest ? 1 : -1) * ((values.get(a.id) ?? 0) - (values.get(b.id) ?? 0)) || a.joinedAt - b.joinedAt);
    const winner = ranked.find((p) => !awarded.has(p.id)) ?? (awards.length === 0 ? ranked[0] : undefined);
    if (!winner) return;
    awarded.add(winner.id);
    awards.push({ id, seatId: winner.id, title, detail: detail(values.get(winner.id) ?? 0) });
  };
  give("head-elf", "Head Elf", totals, (v) => `${v} points`);
  give("mind-reader", "Mind Reader", firsts, (v) => `Hit ${v} top ${v === 1 ? "pick" : "picks"}`, { min: 1 });
  give("elf-slayer", "Elf Slayer", slays, (v) => `Beat Tinsel ${v}×`, { min: 1 });
  if (hitRate.size >= 2) {
    give("open-book", "Open Book", hitRate, () => "Everyone read you right");
    give("mystery-box", "Mystery Box", hitRate, () => "Hardest to shop for", { lowest: true });
  }
  return awards;
}

/** Builds a player's Wish Card from their giftee turns. Undefined if they never were the giftee. */
export function buildWishCard(
  state: RoomState,
  seatId: string,
  token: string,
  elfRead: string | undefined,
  now: number,
): WishCard | undefined {
  const s = seat(state, seatId);
  if (!s || s.kind !== "human") return undefined;
  const turns = state.turns.filter((t) => t.gifteeId === seatId && t.ranking && !t.skipped);
  if (turns.length === 0) return undefined;
  type Want = WishCard["wants"][number];
  const weights = new Map<string, { want: Want; weight: number }>();
  const nopes: WishCard["nopes"] = [];
  const pickCounts = new Map<string, { card: Card; count: number }>();
  let hits = 0;
  let total = 0;
  for (const t of turns) {
    const r = t.ranking!;
    const givers = Object.keys(t.picks).filter((g) => g !== seatId);
    for (const [key, rank] of [["first", 1], ["second", 2], ["third", 3]] as const) {
      const card = t.board.find((c) => c.id === r[key]);
      if (!card) continue;
      const guessedBy = givers.filter((g) => t.picks[g] === card.id).length;
      const weight = 4 - rank;
      const want: Want = { cardId: card.id, name: card.name, icon: card.icon, rank, guessedBy, of: givers.length };
      const prev = weights.get(card.id);
      if (!prev) {
        weights.set(card.id, { want, weight });
      } else {
        prev.weight += weight;
        if (rank < prev.want.rank) prev.want = want;
      }
    }
    if (r.coal) {
      const coal = t.board.find((c) => c.id === r.coal);
      if (coal) nopes.push({ cardId: coal.id, name: coal.name, icon: coal.icon });
    }
    const ranked = [r.first, r.second, r.third];
    for (const g of givers) {
      const pickId = t.picks[g]!;
      total += 1;
      if (ranked.includes(pickId)) hits += 1;
      else if (pickId !== r.coal) {
        const card = t.board.find((c) => c.id === pickId);
        if (card) pickCounts.set(card.id, { card, count: (pickCounts.get(card.id)?.count ?? 0) + 1 });
      }
    }
  }
  const wants = [...weights.values()]
    .sort((a, b) => b.weight - a.weight || a.want.rank - b.want.rank)
    .slice(0, 3)
    .map((w) => w.want);
  const misreadEntry = [...pickCounts.values()].sort((a, b) => b.count - a.count)[0];
  const hitRate = total > 0 ? hits / total : undefined;
  const archetype = archetypeFor(state.notebook[seatId]?.slots ?? {}, total >= 2 ? hitRate : undefined);
  return {
    token,
    name: s.name,
    createdAt: now,
    wants,
    nopes,
    misread: misreadEntry && misreadEntry.count >= 1
      ? { cardId: misreadEntry.card.id, name: misreadEntry.card.name, icon: misreadEntry.card.icon, pickedBy: misreadEntry.count }
      : undefined,
    elfRead: (elfRead ?? ARCHETYPES[archetype].blurb).slice(0, 140),
    archetype,
    currency: state.currency,
    tier: state.tier,
  };
}

// ── Restarts ────────────────────────────────────────────────────────────

/** Prepares a snapshot: timers are frozen so a restart gap can't eat anyone's time. */
export function snapshotOf(state: RoomState, now: number): RoomState {
  const copy = structuredClone(state);
  pauseTimer(copy, now);
  return copy;
}

/**
 * Brings a room back from its snapshot. A "checkpoint" (a room put away while
 * nobody was in it) comes back quietly: it wasn't a restart, so there's no
 * banner and the restart count stays put.
 */
export function restoreRoom(snapshot: RoomState, reason: "shutdown" | "drill" | "checkpoint", now: number): RoomState {
  const state = structuredClone(snapshot);
  for (const s of state.seats) if (s.kind === "human") s.connected = false;
  pauseTimer(state, now);
  if (!state.timer.paused && state.timer.endsAt === undefined) state.timer = { paused: true };
  if (reason === "checkpoint") {
    delete state.restored;
    return state;
  }
  state.restored = { at: now, reason };
  if (reason === "shutdown") state.restartsSurvived += 1;
  return state;
}

// ── Views ───────────────────────────────────────────────────────────────

export interface Viewer {
  role: "tv" | "player" | "solo";
  seatId?: string;
}

export function viewFor(state: RoomState, viewer: Viewer, now: number): ViewState {
  const turn = currentTurn(state);
  let viewTurn: ViewTurn | undefined;
  if (turn) {
    const revealed = !!turn.steps && (state.phase === "reveal" || state.phase === "scores" || state.phase === "finale");
    viewTurn = {
      index: turn.index,
      gifteeId: turn.gifteeId,
      board: turn.board,
      locked: [...turn.locked],
      elfSeal: turn.elf?.seal,
      skipped: turn.skipped,
    };
    if (revealed && turn.ranking) {
      viewTurn.reveal = {
        ranking: turn.ranking,
        picks: turn.picks,
        steps: turn.steps!,
        elf: turn.elf ?? { seal: "" },
        points: turn.points ?? {},
        elfBeaters: turn.elfBeaters ?? [],
        humansWon: turn.humansWon,
      };
    }
    if (viewer.seatId) {
      const mine: ViewTurn["mine"] = {};
      if (turn.gifteeId === viewer.seatId && turn.ranking) mine.ranking = turn.ranking;
      const myPick = turn.picks[viewer.seatId];
      if (myPick) mine.pick = myPick;
      viewTurn.mine = mine;
    }
  }
  const remainingMs =
    state.timer.paused
      ? state.timer.remainingMs
      : state.timer.endsAt !== undefined
        ? Math.max(0, state.timer.endsAt - now)
        : undefined;
  const view: ViewState = {
    code: state.code,
    mode: state.mode,
    phase: state.phase,
    currency: state.currency,
    tier: state.tier,
    bandLabel: bandLabel(state.currency, state.tier),
    seats: state.seats.filter((s) => !state.left.includes(s.id)).map((s) => ({ ...s })),
    order: state.order,
    turnIndex: state.turnIndex,
    turnCount: state.order.length,
    turn: viewTurn,
    scores: state.scores,
    humansVsElf: state.humansVsElf,
    timer: { remainingMs, paused: state.timer.paused, kind: state.timer.kind },
    phaseElapsedMs: Math.max(0, now - state.phaseStartedAt),
    awards: state.awards,
    restored: state.restored,
    restartsSurvived: state.restartsSurvived,
    serverNow: now,
  };
  if (turn && (viewer.role === "tv" || viewer.role === "solo")) {
    view.notebook = { seatId: turn.gifteeId, lines: notebookLines(state) };
  }
  if (viewer.seatId) {
    view.you = {
      seatId: viewer.seatId,
      isGiftee: turn?.gifteeId === viewer.seatId,
      locked: !!turn?.locked.includes(viewer.seatId),
      cardToken: state.cards[viewer.seatId],
      cardKey: state.cardKeys?.[viewer.seatId],
    };
  }
  return view;
}
