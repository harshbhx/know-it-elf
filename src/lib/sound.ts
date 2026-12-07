// Every sound is synthesised with Web Audio (no recordings, no music licences).
// Audio only starts after a tap, as browsers require.
import { load, save } from "./storage.ts";

let ctx: AudioContext | undefined;
let muted = load<boolean>("kie:muted", false);
const listeners = new Set<(muted: boolean) => void>();

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  save("kie:muted", next);
  for (const fn of listeners) fn(next);
}

export function onMuteChange(fn: (muted: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Call from a click/tap handler. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    // "suspended" before a tap; iOS also leaves it "interrupted" after a call or Siri.
    if (ctx.state !== "running") void ctx.resume();
  } catch {
    // no audio here
  }
}

// Any first tap or key press anywhere unlocks sound, so a TV that was refreshed or opened
// straight at /host/CODE still chimes once someone touches it.
if (typeof window !== "undefined") {
  const first = () => unlockAudio();
  window.addEventListener("pointerdown", first, { capture: true, passive: true });
  window.addEventListener("keydown", first, { capture: true });
}

function tone(freq: number, start: number, duration: number, type: OscillatorType = "sine", gain = 0.18): void {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(g).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.05);
}

function noise(start: number, duration: number, gain = 0.12, lowpass = 800): void {
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  g.gain.value = gain;
  src.buffer = buffer;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(ctx.currentTime + start);
}

export const sfx = {
  /** A paper rustle when something is sealed or unwrapped. */
  rustle() {
    noise(0, 0.18, 0.1, 2600);
  },
  /** Bell chime, brighter for better ranks (1 = first). */
  chime(rank: 1 | 2 | 3) {
    const base = rank === 1 ? 880 : rank === 2 ? 740 : 659;
    tone(base, 0, 0.5, "triangle", 0.16);
    tone(base * 1.5, 0.08, 0.6, "sine", 0.1);
    if (rank === 1) tone(base * 2, 0.18, 0.8, "sine", 0.08);
  },
  /** Lump of coal. */
  thud() {
    tone(110, 0, 0.35, "sine", 0.3);
    noise(0, 0.25, 0.15, 300);
  },
  /** Last ten seconds. */
  tick() {
    tone(1200, 0, 0.05, "square", 0.05);
  },
  /** Whoosh for a miss. */
  whoosh() {
    noise(0, 0.35, 0.08, 1400);
  },
};
