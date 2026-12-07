// Shared types for the game engine, the server and the browser.

export type Currency = "INR" | "USD";
export type Tier = 1 | 2 | 3;
export type Region = "IN" | "global";
export type Slot =
  | "practical"
  | "experience"
  | "treat"
  | "cozy"
  | "voucher"
  | "wildcard"
  | "safe";

export const SLOTS: readonly Slot[] = [
  "practical",
  "experience",
  "treat",
  "cozy",
  "voucher",
  "wildcard",
  "safe",
];

export interface DeckItem {
  id: string;
  name: string;
  slot: Slot;
  sub: string;
  icon: string;
  tiers: Tier[];
  region: Region[];
  tags: string[];
}

/** A gift card as it appears on a board. */
export interface Card {
  id: string;
  name: string;
  slot: Slot;
  icon: string;
  tags: string[];
}

export type SeatKind = "human" | "tinsel" | "sprig" | "holly" | "nani";

export interface Seat {
  id: string;
  name: string;
  kind: SeatKind;
  /** "This month I'm…" line, filtered. */
  line?: string;
  connected: boolean;
  joinedAt: number;
}

export interface Ranking {
  first: string;
  second: string;
  third: string;
  coal?: string;
}

export type RevealKind = "coal" | "miss" | "third" | "second" | "first";

export interface RevealStep {
  kind: RevealKind;
  /** Card ids revealed in this step (misses are grouped into one step). */
  cardIds: string[];
  /** Seats that picked these cards. */
  pickers: string[];
  /** Points each picker got in this step. */
  points: number;
}

export interface ElfSeal {
  /** SHA-256 hex of `${pick}:${salt}`, shown before anyone's pick is revealed. */
  seal: string;
  pick?: string;
  salt?: string;
  read?: string;
  source?: "ai" | "heuristic";
}

export interface Turn {
  index: number;
  gifteeId: string;
  board: Card[];
  ranking?: Ranking;
  /** giver seat id → card id */
  picks: Record<string, string>;
  /** seats that have locked in (givers picked, giftee ranked) */
  locked: string[];
  elf?: ElfSeal;
  steps?: RevealStep[];
  /** seat id → points this turn (before Beat-the-Elf bonus) */
  points?: Record<string, number>;
  /** human givers who beat Tinsel this turn (+1 each) */
  elfBeaters?: string[];
  /** true when the best human beat or tied Tinsel; undefined when no human guessed */
  humansWon?: boolean;
  skipped?: boolean;
}

export type Phase = "lobby" | "board" | "picking" | "reveal" | "scores" | "finale";

export interface NotebookEntry {
  /** slot → weighted preference (3 for 1st, 2 for 2nd, 1 for 3rd, -3 for coal) */
  slots: Partial<Record<Slot, number>>;
  /** tag → weighted preference */
  tags: Record<string, number>;
  lines: string[];
}

export interface TimerState {
  /** Epoch ms when the timer ends; absent when paused or not running. */
  endsAt?: number;
  /** Remaining ms, kept while paused (restarts, rehydration). */
  remainingMs?: number;
  paused: boolean;
  /** What happens when it fires. */
  kind?: "picking" | "reveal" | "scores" | "grace";
}

export interface WishCard {
  token: string;
  name: string;
  createdAt: number;
  wants: { cardId: string; name: string; icon: string; rank: 1 | 2 | 3; guessedBy: number; of: number }[];
  nopes: { cardId: string; name: string; icon: string }[];
  misread?: { cardId: string; name: string; icon: string; pickedBy: number };
  elfRead: string;
  archetype: Archetype;
  currency: Currency;
  tier: Tier;
}

export type Archetype = "open-book" | "mystery-box" | "practical-elf" | "experience-seeker" | "cozy-soul";

export interface Award {
  id: "head-elf" | "mind-reader" | "open-book" | "mystery-box" | "elf-slayer";
  seatId: string;
  title: string;
  detail: string;
}

export interface RoomState {
  v: 1;
  code: string;
  mode: "party" | "solo";
  phase: Phase;
  createdAt: number;
  seed: number;
  currency: Currency;
  tier: Tier;
  region: Region;
  seats: Seat[];
  /** Giftee order (seat ids), filled when the game starts. */
  order: string[];
  turnIndex: number;
  turns: Turn[];
  scores: Record<string, number>;
  humansVsElf: { humans: number; elf: number };
  notebook: Record<string, NotebookEntry>;
  group: NotebookEntry;
  timer: TimerState;
  phaseStartedAt: number;
  awards?: Award[];
  /** seat id → wish card token (only sent to that seat) */
  cards: Record<string, string>;
  /** Board item ids used so far, to avoid repeats. */
  usedSubs: string[];
  /** Rehydrated after a restart and waiting for a player to return. */
  restored?: { at: number; reason: "shutdown" | "drill" };
  restartsSurvived: number;
  /** seat id → SHA-256 of that seat's secret token (never sent to clients). */
  auth: Record<string, string>;
  /** SHA-256 of the TV's host token (party rooms). */
  hostTokenHash?: string;
  /** Seats that were removed by the host during a game. */
  left: string[];
  /** Used once per turn: extra time when the giftee hasn't ranked yet. */
  graceUsed: boolean;
  lastActivityAt: number;
  /** Turns already counted in the most-wanted tallies, so a restart never counts one twice. */
  talliedThrough?: number;
  /** seat id → the key that lets that player delete their wish card (only ever sent to them). */
  cardKeys?: Record<string, string>;
}

// ── Wire protocol (JSON over WebSocket, v1) ─────────────────────────────

export type ClientRole = "tv" | "player" | "solo";

export type ClientMessage =
  | { t: "hello"; room?: string; seatToken?: string; hostToken?: string; role: ClientRole; name?: string; line?: string }
  | { t: "start" }
  | { t: "line"; text: string }
  | { t: "rank"; first: string; second: string; third: string; coal?: string }
  | { t: "pick"; cardId: string }
  /** `phase` and `turn` say which screen it was pressed on: a stale or doubled tap is ignored. */
  | { t: "next"; phase?: Phase; turn?: number }
  | { t: "kick"; seatId: string }
  | { t: "drill" }
  | { t: "ping"; at: number };

/** What one connection is allowed to see. */
export interface ViewState {
  code: string;
  mode: "party" | "solo";
  phase: Phase;
  currency: Currency;
  tier: Tier;
  bandLabel: string;
  seats: Seat[];
  order: string[];
  turnIndex: number;
  turnCount: number;
  turn?: ViewTurn;
  scores: Record<string, number>;
  humansVsElf: { humans: number; elf: number };
  notebook?: { seatId: string; lines: string[] };
  timer: { remainingMs?: number; paused: boolean; kind?: string };
  phaseElapsedMs: number;
  awards?: Award[];
  /** This connection's own seat. */
  you?: { seatId: string; isGiftee: boolean; locked: boolean; cardToken?: string; cardKey?: string };
  restored?: { at: number; reason: "shutdown" | "drill" };
  restartsSurvived: number;
  serverNow: number;
}

export interface ViewTurn {
  index: number;
  gifteeId: string;
  board: Card[];
  locked: string[];
  elfSeal?: string;
  /** Present only once the turn is revealed. */
  reveal?: {
    ranking: Ranking;
    picks: Record<string, string>;
    steps: RevealStep[];
    elf: ElfSeal;
    points: Record<string, number>;
    elfBeaters: string[];
    humansWon?: boolean;
  };
  /** The viewer's own ranking or pick while picking. */
  mine?: { ranking?: Ranking; pick?: string };
  skipped?: boolean;
}

export type ServerMessage =
  | { t: "welcome"; seatId?: string; seatToken?: string; hostToken?: string; room: string; state: ViewState }
  | { t: "state"; state: ViewState }
  | { t: "pong"; at: number; serverNow: number }
  | { t: "error"; code: string; message: string }
  | { t: "bye"; reason: string };
