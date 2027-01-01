import { rollup, type PeriodMetrics } from "./explain";
import { planState } from "./plan";
import type { DailyRevenue } from "./types";

export type PlanCauseKind = "availability" | "market";

export interface PlanCause {
  /** Null when the window is on plan or above it. */
  kind: PlanCauseKind | null;
  /** Short name used in the chart legend and the highlighted phrase. */
  label: string;
  /** Days the chart paints in the cause colour. Empty when there is no miss. */
  days: string[];
  state: ReturnType<typeof planState>;
}

/**
 * Why this window sits under plan.
 * Same rule as the asset table: availability under 97% names availability,
 * otherwise the miss is the market. Days come from the same daily rows.
 */
export function planCause(metrics: PeriodMetrics, days: DailyRevenue[]): PlanCause {
  const state = planState(metrics.totalCents, metrics.planCents, metrics.availabilityPct, true);
  if (state === "on_plan" || state === "above_plan" || metrics.planCents <= 0) {
    return {
      kind: null,
      label: state === "above_plan" ? "Above plan" : "On plan",
      days: [],
      state,
    };
  }
  if (state === "below_availability") {
    const hit = uniqueDates(days.filter((row) => row.trading && row.availabilityPct < 97));
    return { kind: "availability", label: "Availability", days: hit, state };
  }
  const byDate = new Map<string, DailyRevenue[]>();
  for (const row of days) {
    if (!row.trading) continue;
    const list = byDate.get(row.date) ?? [];
    list.push(row);
    byDate.set(row.date, list);
  }
  const hit = [...byDate.entries()]
    .filter(([, rows]) => {
      const day = rollup(rows);
      return day.totalCents < day.planCents;
    })
    .map(([date]) => date)
    .sort();
  return { kind: "market", label: "Market", days: hit, state };
}

export function planCauseReason(cause: PlanCause): string {
  if (cause.kind === "availability") return "Availability is the reason this window sits under plan.";
  if (cause.kind === "market") return "The market is the reason this window sits under plan.";
  if (cause.state === "above_plan") return "This window sits above plan.";
  return "This window sits on plan.";
}

function uniqueDates(rows: DailyRevenue[]): string[] {
  return [...new Set(rows.map((row) => row.date))].sort();
}
