import { describe, expect, it } from "vitest";
import {
  disagreesWithForecast,
  intervalMatches,
  matchingTimestamps,
  matchSummary,
  slotAction,
  stepTimestamp,
} from "../lib/day-filter";
import type { DispatchInterval } from "../lib/types";

function slot(partial: Partial<DispatchInterval> & Pick<DispatchInterval, "ts" | "powerKw">): DispatchInterval {
  return {
    assetId: "lechfeld-1",
    market: "DA",
    priceEurMwh: 40,
    daEurMwh: 40,
    revenueCents: 0,
    socPct: 50,
    availableKw: 50_000,
    reservedKw: { afrrPos: 0, afrrNeg: 0, fcr: 0 },
    quality: "ok",
    outageReason: null,
    ...partial,
  };
}

describe("day filter", () => {
  it("names charge, discharge, and hold from settled power", () => {
    expect(slotAction(slot({ ts: "a", powerKw: -12_000 }))).toBe("charge");
    expect(slotAction(slot({ ts: "b", powerKw: 8_000 }))).toBe("discharge");
    expect(slotAction(slot({ ts: "c", powerKw: 0 }))).toBe("hold");
    expect(slotAction(slot({ ts: "d", powerKw: 8_000, quality: "delayed" }))).toBeNull();
  });

  it("marks a disagreement when the settled action left the morning forecast", () => {
    const held = slot({ ts: "t", powerKw: 0 });
    const charged = slot({ ts: "t", powerKw: -10_000 });
    expect(disagreesWithForecast(held, charged)).toBe(true);
    expect(disagreesWithForecast(charged, charged)).toBe(false);
    expect(intervalMatches("disagreement", held, charged)).toBe(true);
    expect(intervalMatches("charge", charged, held)).toBe(true);
    expect(intervalMatches("discharge", charged, held)).toBe(false);
  });

  it("steps through matching quarter-hours and stops at the ends", () => {
    const matches = ["t1", "t3", "t5"];
    expect(stepTimestamp(matches, null, 1)).toBe("t1");
    expect(stepTimestamp(matches, "t1", 1)).toBe("t3");
    expect(stepTimestamp(matches, "t5", 1)).toBe("t5");
    expect(stepTimestamp(matches, "t2", 1)).toBe("t3");
    expect(stepTimestamp(matches, "t2", -1)).toBe("t1");
  });

  it("lists matching timestamps and writes a plain summary", () => {
    const intervals = [
      slot({ ts: "t1", powerKw: -1 }),
      slot({ ts: "t2", powerKw: 1 }),
      slot({ ts: "t3", powerKw: 0 }),
    ];
    const forecast = new Map([
      ["t1", slot({ ts: "t1", powerKw: -1 })],
      ["t2", slot({ ts: "t2", powerKw: 0 })],
      ["t3", slot({ ts: "t3", powerKw: 0 })],
    ]);
    expect(matchingTimestamps("discharge", intervals, forecast)).toEqual(["t2"]);
    expect(matchingTimestamps("disagreement", intervals, forecast)).toEqual(["t2"]);
    expect(matchSummary("disagreement", 1, true)).toBe("1 quarter-hour disagreed with the morning forecast");
    expect(matchSummary("charge", 4, true)).toBe("4 quarter-hours charged");
  });
});
