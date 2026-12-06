// Tinsel's call limits: no network, just the counters that guard the AI bill.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aiMode, allowCall, resetAiLimitsForTests } from "../netlify/server/ai.ts";

const saved = { ...process.env };
const at = (iso: string) => Date.parse(iso);

describe("AI limits", () => {
  beforeEach(() => {
    resetAiLimitsForTests();
    delete process.env.AI_KILL;
    delete process.env.GEMINI_API_KEY;
    delete process.env.TINSEL_DAILY_CALLS;
    delete process.env.TINSEL_NETWORK_DAILY_CALLS;
  });

  afterEach(() => {
    process.env = { ...saved };
    resetAiLimitsForTests();
  });

  it("stops calling for the rest of the UTC day after the daily limit", () => {
    process.env.TINSEL_DAILY_CALLS = "3";
    const t = at("2026-12-07T10:00:00Z");
    expect([0, 1, 2, 3].map((i) => allowCall(t + i * 61_000))).toEqual([true, true, true, false]);
    expect(allowCall(at("2026-12-07T23:59:00Z"))).toBe(false);
    expect(allowCall(at("2026-12-08T00:00:01Z"))).toBe(true);
  });

  it("keeps the per-minute limit", () => {
    const t = at("2026-12-07T10:00:00Z");
    const results = Array.from({ length: 61 }, () => allowCall(t));
    expect(results.filter(Boolean)).toHaveLength(60);
    expect(allowCall(t + 61_000)).toBe(true);
  });

  it("reports resting once the day's calls are used, and wakes up the next day", () => {
    process.env.KIE_GEMINI_KEY = "test-key";
    process.env.TINSEL_DAILY_CALLS = "1";
    const t = at("2026-12-07T10:00:00Z");
    expect(aiMode(t)).toBe("direct");
    expect(allowCall(t)).toBe(true);
    expect(aiMode(t)).toBe("resting");
    expect(aiMode(at("2026-12-08T00:00:00Z"))).toBe("direct");
  });

  it("lets one network spend only its share of the day's calls", () => {
    process.env.TINSEL_DAILY_CALLS = "10";
    process.env.TINSEL_NETWORK_DAILY_CALLS = "3";
    const t = at("2026-12-07T10:00:00Z");
    const bot = [0, 1, 2, 3, 4].map((i) => allowCall(t + i * 61_000, "198.51.100.7"));
    expect(bot).toEqual([true, true, true, false, false]);
    expect(allowCall(t + 6 * 61_000, "2001:db8:1:2::/64")).toBe(true);
    expect(allowCall(t + 7 * 61_000)).toBe(true); // a restored room has no network: only the day's limit
    expect(allowCall(at("2026-12-08T00:00:01Z"), "198.51.100.7")).toBe(true); // a new day, a new share
  });

  it("is off, not resting, when the kill switch is on", () => {
    process.env.AI_KILL = "1";
    process.env.TINSEL_DAILY_CALLS = "0";
    expect(aiMode(at("2026-12-07T10:00:00Z"))).toBe("off");
  });
});
