// localStorage that never throws (private modes and embedded browsers can refuse it).
// When it's refused, values live in memory for the life of the tab instead, so a
// host token or a seat token still survives a reconnect or a restart drill.

const memory = new Map<string, string>();

export function load<T>(key: string, fallback: T): T {
  let raw: string | null | undefined;
  try {
    raw = localStorage.getItem(key);
  } catch {
    raw = undefined;
  }
  raw ??= memory.get(key) ?? null;
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    localStorage.setItem(key, raw);
  } catch {
    // Kept in memory above.
  }
}

export function forget(key: string): void {
  memory.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export interface Session {
  room: string;
  seatToken?: string;
  hostToken?: string;
  savedAt: number;
}

const SESSION_TTL = 3 * 60 * 60_000;

export function loadSession(kind: "solo" | "player" | "host", room?: string): Session | undefined {
  const key = room ? `kie:${kind}:${room}` : `kie:${kind}`;
  const session = load<Session | undefined>(key, undefined);
  if (!session || Date.now() - session.savedAt > SESSION_TTL) return undefined;
  return session;
}

export function saveSession(kind: "solo" | "player" | "host", session: Omit<Session, "savedAt">, perRoom = false): void {
  const key = perRoom ? `kie:${kind}:${session.room}` : `kie:${kind}`;
  save(key, { ...session, savedAt: Date.now() });
}

export function clearSession(kind: "solo" | "player" | "host", room?: string): void {
  forget(room ? `kie:${kind}:${room}` : `kie:${kind}`);
}

/** The key that lets this device delete a wish card it made. */
export function saveCardKey(token: string, key: string): void {
  save(`kie:card:${token}`, key);
}

export function loadCardKey(token: string): string | undefined {
  const key = load<unknown>(`kie:card:${token}`, undefined);
  return typeof key === "string" ? key : undefined;
}

export function forgetCardKey(token: string): void {
  forget(`kie:card:${token}`);
}

/**
 * The front page's join pill hands the room and name to /join in session
 * storage (never in the URL), and /join joins straight away. One use only.
 */
export function saveJoinDraft(draft: { room: string; name: string }): void {
  try {
    sessionStorage.setItem("kie:join-draft", JSON.stringify({ ...draft, at: Date.now() }));
  } catch {
    // ignore
  }
}

export function takeJoinDraft(room: string): { name: string } | undefined {
  try {
    const raw = sessionStorage.getItem("kie:join-draft");
    sessionStorage.removeItem("kie:join-draft");
    if (!raw) return undefined;
    const draft = JSON.parse(raw) as { room?: unknown; name?: unknown; at?: unknown };
    if (draft.room !== room || typeof draft.at !== "number" || Date.now() - draft.at > 60_000) return undefined;
    return { name: typeof draft.name === "string" ? draft.name.slice(0, 14) : "" };
  } catch {
    return undefined;
  }
}
