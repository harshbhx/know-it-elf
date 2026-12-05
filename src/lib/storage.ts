// localStorage that never throws (private modes and embedded browsers can refuse it).

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function forget(key: string): void {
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
