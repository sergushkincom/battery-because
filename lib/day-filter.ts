import type { DispatchInterval } from "./types";

export type DayFilter = "all" | "charge" | "discharge" | "disagreement";

export const DAY_FILTERS: { id: DayFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "charge", label: "Charge" },
  { id: "discharge", label: "Discharge" },
  { id: "disagreement", label: "Disagreement" },
];

export type SlotAction = "charge" | "discharge" | "hold";

export function slotAction(interval: Pick<DispatchInterval, "quality" | "powerKw"> | null | undefined): SlotAction | null {
  if (!interval || interval.quality !== "ok") return null;
  if (interval.powerKw < 0) return "charge";
  if (interval.powerKw > 0) return "discharge";
  return "hold";
}

/** Settled action differed from the morning forecast for the same quarter-hour. */
export function disagreesWithForecast(
  actual: Pick<DispatchInterval, "quality" | "powerKw">,
  forecast: Pick<DispatchInterval, "quality" | "powerKw"> | null | undefined,
): boolean {
  const settled = slotAction(actual);
  const morning = slotAction(forecast);
  return settled != null && morning != null && settled !== morning;
}

export function intervalMatches(
  filter: DayFilter,
  actual: Pick<DispatchInterval, "quality" | "powerKw">,
  forecast: Pick<DispatchInterval, "quality" | "powerKw"> | null | undefined,
): boolean {
  if (filter === "all") return true;
  if (filter === "disagreement") return disagreesWithForecast(actual, forecast);
  return slotAction(actual) === filter;
}

export function matchingTimestamps(
  filter: DayFilter,
  intervals: DispatchInterval[],
  forecastByTs: Map<string, DispatchInterval>,
): string[] {
  return intervals.filter((interval) => intervalMatches(filter, interval, forecastByTs.get(interval.ts))).map((interval) => interval.ts);
}

/** Step through matching quarter-hours. A selection outside the match list jumps to the nearest neighbour in that direction. */
export function stepTimestamp(matches: string[], selected: string | null, direction: -1 | 1): string | null {
  if (matches.length === 0) return selected;
  if (!selected) return direction === 1 ? matches[0] : matches[matches.length - 1];
  const index = matches.indexOf(selected);
  if (index >= 0) {
    const next = index + direction;
    if (next < 0 || next >= matches.length) return selected;
    return matches[next];
  }
  if (direction === 1) return matches.find((ts) => ts > selected) ?? matches[matches.length - 1];
  return [...matches].reverse().find((ts) => ts < selected) ?? matches[0];
}

export function matchSummary(filter: DayFilter, count: number, forecastAvailable: boolean): string {
  if (filter === "all") return `${count} quarter-hours`;
  if (filter === "charge") return count === 1 ? "1 quarter-hour charged" : `${count} quarter-hours charged`;
  if (filter === "discharge") return count === 1 ? "1 quarter-hour discharged" : `${count} quarter-hours discharged`;
  if (!forecastAvailable) return "No morning forecast for this day.";
  return count === 1
    ? "1 quarter-hour disagreed with the morning forecast"
    : `${count} quarter-hours disagreed with the morning forecast`;
}
