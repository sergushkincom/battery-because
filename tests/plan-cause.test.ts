import { describe, expect, it } from "vitest";
import { rollup } from "../lib/explain";
import { getDataset } from "../lib/mock/generate";
import { portfolioExplain } from "../lib/page-model";
import { planCause, planCauseReason } from "../lib/plan-cause";
import { readQuery } from "../lib/query";

const ds = getDataset();

function causeFor(portfolio: string, period: string) {
  const view = portfolioExplain(ds, readQuery({ portfolio, period }));
  return { view, cause: planCause(rollup(view.actual), view.actual) };
}

describe("plan cause", () => {
  it("names availability on Kestrel Fund I for the last seven days, on the low-availability dates", () => {
    const { cause } = causeFor("kestrel", "7d");
    expect(cause.kind).toBe("availability");
    expect(cause.days).toEqual(["2026-11-16", "2026-11-17", "2026-11-18"]);
    expect(planCauseReason(cause)).toBe("Availability is the reason this window sits under plan.");
  });

  it("names the market on Stadtwerk Elbe for the last seven days", () => {
    const { cause } = causeFor("elbe", "7d");
    expect(cause.kind).toBe("market");
    expect(cause.days.length).toBeGreaterThan(0);
    expect(planCauseReason(cause)).toBe("The market is the reason this window sits under plan.");
  });

  it("paints no cause days when the window is above plan", () => {
    const { cause } = causeFor("kestrel", "ytd");
    expect(cause.kind).toBeNull();
    expect(cause.days).toEqual([]);
    expect(cause.state).toBe("above_plan");
  });
});
