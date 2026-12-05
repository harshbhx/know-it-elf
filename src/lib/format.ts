export function duration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export function ago(ms: number | null | undefined, now = Date.now()): string {
  if (!ms) return "not yet";
  return `${duration(now - ms)} ago`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export const SLOT_NAMES: Record<string, string> = {
  practical: "Practical",
  experience: "Experience",
  treat: "Treat",
  cozy: "Cosy",
  voucher: "Voucher",
  wildcard: "Wildcard",
  safe: "Classic",
};
