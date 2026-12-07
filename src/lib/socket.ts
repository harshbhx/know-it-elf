// The game connection: one WebSocket to Netlify Server, with reconnects that
// survive phone locks (iOS suspends background tabs), flaky mobile networks and
// server restarts (close code 1012 means "reconnect right now").
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, ServerMessage, ViewState } from "../../shared/types.ts";

export type Status = "connecting" | "open" | "reconnecting" | "restarting" | "offline" | "closed" | "resting";

const FATAL = new Set(["no-room", "not-host", "room-full", "game-over", "busy", "already-joined", "slow-down"]);

/**
 * A tab that stays hidden this long lets go of its socket, so an idle server
 * can scale to zero; it reconnects the moment the tab is shown again.
 */
const NAP_AFTER_MS = 3 * 60_000;

export interface GameConnection {
  state?: ViewState;
  status: Status;
  /** Errors from the last action (shown as a toast). */
  error?: string;
  /** A fatal problem: the connection won't retry. */
  fatal?: string;
  /** This seat (or the host screen) was opened in another tab or device, which now plays. */
  elsewhere: boolean;
  bye?: string;
  send: (message: ClientMessage) => void;
  clearError: () => void;
  retry: () => void;
  /** Set briefly after a reconnect that followed a server restart. */
  restartedAt?: number;
}

export function useGame(options: {
  enabled: boolean;
  hello: () => ClientMessage;
  onWelcome?: (message: Extract<ServerMessage, { t: "welcome" }>) => void;
}): GameConnection {
  const [state, setState] = useState<ViewState>();
  const [status, setStatus] = useState<Status>("connecting");
  const [error, setError] = useState<string>();
  const [fatal, setFatal] = useState<string>();
  const [elsewhere, setElsewhere] = useState(false);
  const [bye, setBye] = useState<string>();
  const [restartedAt, setRestartedAt] = useState<number>();
  const ws = useRef<WebSocket | undefined>(undefined);
  const attempts = useRef(0);
  const stopped = useRef(false);
  const timers = useRef<{ retry?: ReturnType<typeof setTimeout>; ping?: ReturnType<typeof setInterval>; pong?: ReturnType<typeof setTimeout> }>({});
  const helloRef = useRef(options.hello);
  const welcomeRef = useRef(options.onWelcome);
  const afterRestart = useRef(false);
  /** We closed the socket ourselves because the tab was hidden. */
  const napping = useRef(false);
  const stateRef = useRef<ViewState | undefined>(undefined);
  stateRef.current = state;
  helloRef.current = options.hello;
  welcomeRef.current = options.onWelcome;

  const clearTimers = () => {
    const t = timers.current;
    if (t.retry) clearTimeout(t.retry);
    if (t.ping) clearInterval(t.ping);
    if (t.pong) clearTimeout(t.pong);
    timers.current = {};
  };

  const connect = useCallback(() => {
    if (stopped.current || napping.current) return;
    clearTimers();
    // Unhook the old socket before closing it: a browser can take a minute to report a dead
    // socket's close, and its late onclose must not touch the new socket's timers.
    if (ws.current) drop(ws.current);
    ws.current = undefined;
    const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`;
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      scheduleRetry();
      return;
    }
    ws.current = socket;
    /** Whether the server has said welcome on this socket: errors before that mean the hello failed. */
    let welcomed = false;
    socket.onopen = () => {
      attempts.current = 0;
      socket.send(JSON.stringify(helloRef.current()));
      timers.current.ping = setInterval(() => {
        if (socket.readyState !== WebSocket.OPEN) return;
        socket.send(JSON.stringify({ t: "ping", at: Date.now() }));
        timers.current.pong ??= setTimeout(() => {
          // No pong: the socket is dead even if the browser hasn't noticed. Don't wait for the
          // closing handshake (Chrome gives it 60 s): let it go and reconnect now.
          timers.current.pong = undefined;
          if (ws.current !== socket) return;
          drop(socket);
          ws.current = undefined;
          clearTimers();
          scheduleRetry();
        }, 6_000);
      }, 10_000);
    };
    socket.onmessage = (event) => {
      let message: ServerMessage;
      try {
        message = JSON.parse(String(event.data)) as ServerMessage;
      } catch {
        return;
      }
      if (message.t === "pong") {
        if (timers.current.pong) clearTimeout(timers.current.pong);
        timers.current.pong = undefined;
        return;
      }
      if (message.t === "welcome") {
        welcomed = true;
        setStatus("open");
        setFatal(undefined);
        welcomeRef.current?.(message);
        setState(message.state);
        if (afterRestart.current) {
          afterRestart.current = false;
          setRestartedAt(Date.now());
        }
        return;
      }
      if (message.t === "state") {
        setState(message.state);
        return;
      }
      if (message.t === "error") {
        // A hello that fails is fatal even mid-game (the room is gone after a restart, say):
        // retrying would only fail again every few seconds. After a welcome, it's a toast.
        if (FATAL.has(message.code) && ws.current === socket && !welcomed) {
          stopped.current = true;
          setFatal(message.message);
          setStatus("closed");
          socket.close();
          return;
        }
        setError(message.message);
        return;
      }
      if (message.t === "bye") {
        stopped.current = true;
        setBye(message.reason);
        setStatus("closed");
      }
    };
    socket.onclose = (event) => {
      if (ws.current !== socket) return;
      clearTimers();
      if (napping.current) {
        setStatus("resting");
        return;
      }
      if (event.code === 4005) {
        // The server paused a room that had gone quiet: wait for a tap on Resume.
        stopped.current = true;
        setStatus("resting");
        return;
      }
      if (stopped.current || event.code === 4003) {
        setStatus("closed");
        return;
      }
      if (event.code === 4001) {
        // This seat was opened in another tab or device.
        stopped.current = true;
        setElsewhere(true);
        setStatus("closed");
        return;
      }
      if (event.code === 1012) {
        afterRestart.current = true;
        setStatus("restarting");
        timers.current.retry = setTimeout(connect, 150);
        return;
      }
      scheduleRetry();
    };
    socket.onerror = () => {
      // onclose follows.
    };
  }, []);

  function drop(socket: WebSocket) {
    socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
    try {
      socket.close();
    } catch {
      // ignore
    }
  }

  function scheduleRetry() {
    attempts.current += 1;
    if (attempts.current > 12) {
      setStatus("offline");
      return;
    }
    setStatus("reconnecting");
    const delay = Math.min(4_000, 250 * 2 ** (attempts.current - 1));
    timers.current.retry = setTimeout(connect, delay);
  }

  const retry = useCallback(() => {
    stopped.current = false;
    napping.current = false;
    attempts.current = 0;
    setFatal(undefined);
    setElsewhere(false);
    connect();
  }, [connect]);

  useEffect(() => {
    if (!options.enabled) return;
    stopped.current = false;
    connect();
    const wake = () => {
      if (stopped.current) return;
      if (napping.current) {
        if (document.visibilityState !== "visible") return;
        napping.current = false;
      }
      const socket = ws.current;
      if (!socket || socket.readyState === WebSocket.CLOSED || socket.readyState === WebSocket.CLOSING) {
        attempts.current = 0;
        connect();
      } else if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ t: "ping", at: Date.now() }));
      }
    };
    let napTimer: ReturnType<typeof setTimeout> | undefined;
    const onVisible = () => {
      if (napTimer) clearTimeout(napTimer);
      if (document.visibilityState === "visible") {
        if (napping.current) {
          napping.current = false;
          attempts.current = 0;
          connect();
          return;
        }
        wake();
        return;
      }
      napTimer = setTimeout(() => {
        if (document.visibilityState !== "hidden" || stopped.current) return;
        napping.current = true;
        ws.current?.close(1000, "Tab hidden");
      }, NAP_AFTER_MS);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", wake);
    window.addEventListener("online", wake);
    // A tab opened in the background never fires visibilitychange: start its nap timer now.
    if (document.visibilityState === "hidden") onVisible();
    return () => {
      stopped.current = true;
      if (napTimer) clearTimeout(napTimer);
      clearTimers();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", wake);
      window.removeEventListener("online", wake);
      if (ws.current) drop(ws.current);
      ws.current = undefined;
    };
  }, [options.enabled, connect]);

  const send = useCallback((message: ClientMessage) => {
    const socket = ws.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError("Reconnecting… try again in a second.");
      return;
    }
    socket.send(JSON.stringify(message));
  }, []);

  return { state, status, error, fatal, elsewhere, bye, send, clearError: () => setError(undefined), retry, restartedAt };
}

/** Keeps the screen awake during a game (re-acquired when the tab comes back). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        // Not allowed (battery saver, iframe, older iOS): fine.
      }
    };
    void acquire();
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}
