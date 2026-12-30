import { describe, expect, it } from "vitest";
import { chargeAt, lastKnownInterval, nextPlayhead, storedMwh } from "../lib/day-charge";
import type { DispatchInterval } from "../lib/types";

function slot(partial: Partial<DispatchInterval> & Pick<DispatchInterval, "ts" | "socPct">): DispatchInterval {
  return {
    assetId: "lechfeld-1",
    powerKw: 0,
    market: null,
    priceEurMwh: null,
    daEurMwh: 40,
    revenueCents: 0,
    availableKw: 50_000,
    reservedKw: { afrrPos: 0, afrrNeg: 0, fcr: 0 },
    quality: "ok",
    outageReason: null,
    ...partial,
  };
}

describe("day charge", () => {
  const day = [
    slot({ ts: "t0", socPct: 12, powerKw: 0 }),
    slot({ ts: "t1", socPct: 40, powerKw: -20_000 }),
    slot({ ts: "t2", socPct: 40, powerKw: 0, quality: "missing" }),
    slot({ ts: "t3", socPct: 18, powerKw: 15_000 }),
    slot({ ts: "t4", socPct: 18, quality: "delayed" }),
  ];

  it("shows the last known reading when no quarter-hour is picked", () => {
    expect(lastKnownInterval(day)?.ts).toBe("t3");
    expect(chargeAt(day, null)).toMatchObject({ socPct: 18, action: "discharge", delayed: false });
  });

  it("follows the picked quarter-hour, and holds the last settled SoC across a gap", () => {
    expect(chargeAt(day, "t1")).toMatchObject({ socPct: 40, action: "charge" });
    expect(chargeAt(day, "t2")).toMatchObject({ socPct: 40, action: "missing" });
    expect(chargeAt(day, "t4")).toMatchObject({ socPct: 18, action: "delayed", delayed: true });
  });

  it("steps the playhead through the day and stops at the end", () => {
    expect(nextPlayhead(day, null)).toBe("t0");
    expect(nextPlayhead(day, "t0")).toBe("t1");
    expect(nextPlayhead(day, "t4")).toBeNull();
  });

  it("turns state of charge into stored energy", () => {
    expect(storedMwh(50, 100_000)).toBe(50);
  });
});
