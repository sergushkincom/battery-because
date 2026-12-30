import { slotAction, type SlotAction } from "./day-filter";
import type { DispatchInterval } from "./types";

export type ChargeAction = SlotAction | "offline" | "missing" | "delayed";

export interface ChargeReading {
  interval: DispatchInterval | null;
  socPct: number;
  delayed: boolean;
  action: ChargeAction | null;
}

/** Last interval that still has telemetry. Delayed slots keep the carried-forward SoC in the book, but the chart hides them. */
export function lastKnownInterval(intervals: DispatchInterval[]): DispatchInterval | null {
  for (let i = intervals.length - 1; i >= 0; i -= 1) {
    if (intervals[i].quality !== "delayed") return intervals[i];
  }
  return intervals[0] ?? null;
}

export function chargeAction(interval: DispatchInterval | null): ChargeAction | null {
  if (!interval) return null;
  if (interval.quality === "delayed") return "delayed";
  if (interval.quality === "missing") return "missing";
  if (interval.outageReason && interval.availableKw <= 0) return "offline";
  return slotAction(interval);
}

/**
 * Charge the battery should show. With no quarter-hour picked, that is the last
 * known reading of the day. A delayed or missing slot keeps the last settled SoC.
 */
export function chargeAt(intervals: DispatchInterval[], ts: string | null): ChargeReading {
  if (intervals.length === 0) {
    return { interval: null, socPct: 0, delayed: false, action: null };
  }
  const fallback = lastKnownInterval(intervals);
  const index = ts ? intervals.findIndex((row) => row.ts === ts) : -1;
  const interval = index >= 0 ? intervals[index] : fallback;
  if (!interval) return { interval: null, socPct: 0, delayed: false, action: null };

  let socPct = interval.socPct;
  if (interval.quality !== "ok") {
    const from = index >= 0 ? index : intervals.length - 1;
    for (let i = from; i >= 0; i -= 1) {
      if (intervals[i].quality === "ok") {
        socPct = intervals[i].socPct;
        break;
      }
    }
  }

  return {
    interval,
    socPct,
    delayed: interval.quality === "delayed",
    action: chargeAction(interval),
  };
}

export function storedMwh(socPct: number, energyKwh: number): number {
  return (socPct / 100) * (energyKwh / 1000);
}

export function nextPlayhead(intervals: DispatchInterval[], current: string | null): string | null {
  if (intervals.length === 0) return null;
  if (!current) return intervals[0].ts;
  const index = intervals.findIndex((row) => row.ts === current);
  if (index < 0) return intervals[0].ts;
  return intervals[index + 1]?.ts ?? null;
}
