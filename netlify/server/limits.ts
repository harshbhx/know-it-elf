// Per-network limits, kept in memory. A party shares one IP (everyone is on
// the same Wi-Fi), so the numbers are set for a household, not for a single
// device.

/**
 * The key a client's limits are counted under: an IPv4 address, or the /64
 * an IPv6 address belongs to (one household or phone gets a whole /64, so
 * counting single IPv6 addresses would let one device rotate past every
 * limit). Undefined when the address isn't known: then only the server-wide
 * caps apply, so a missing header can never lock everyone out together.
 */
export function networkKey(ip: string | undefined): string | undefined {
  const value = (ip ?? "").trim().toLowerCase();
  if (!value || value === "unknown") return undefined;
  const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  if (/^\d+\.\d+\.\d+\.\d+$/.test(value)) return value;
  if (!value.includes(":")) return undefined;
  // Expand "::" so the first four groups are the network.
  const [head, tail] = value.split("::");
  const left = head ? head.split(":") : [];
  const right = tail !== undefined && tail !== "" ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export class RateLimit {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  /** Records a hit for `key`; false when `key` is over the limit. */
  hit(key: string, now = Date.now()): boolean {
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length >= this.max) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    // Don't let a scan of many IPs grow this without bound.
    if (this.hits.size > 10_000) this.prune(now);
    return true;
  }

  private prune(now: number): void {
    for (const [key, list] of this.hits) {
      if (!list.some((t) => now - t < this.windowMs)) this.hits.delete(key);
    }
    if (this.hits.size > 10_000) this.hits.clear();
  }

  /** Test hook. */
  reset(): void {
    this.hits.clear();
  }
}

/** Counts open things per key (sockets per IP). */
export class Counter {
  private counts = new Map<string, number>();

  get(key: string): number {
    return this.counts.get(key) ?? 0;
  }

  add(key: string): void {
    this.counts.set(key, this.get(key) + 1);
  }

  remove(key: string): void {
    const next = this.get(key) - 1;
    if (next > 0) this.counts.set(key, next);
    else this.counts.delete(key);
  }

  reset(): void {
    this.counts.clear();
  }
}
