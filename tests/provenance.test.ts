import { describe, expect, it } from "vitest";
import { formatEUR, formatNumber } from "../lib/format";
import { generate } from "../lib/mock/generate";
import {
  CONFIDENCE_STATES,
  bidFact,
  forecastFact,
  planBasis,
  planFact,
  whyFor,
  type MadeFact,
} from "../lib/provenance";
import { readQuery } from "../lib/query";
import { DEMO_TODAY } from "../lib/time";

const ds = generate();
const q = readQuery({});

function noPercent(fact: MadeFact) {
  expect(fact.confidence).not.toMatch(/%/);
  expect(fact.confidenceNote).not.toMatch(/%/);
  expect(CONFIDENCE_STATES).toContain(fact.confidence);
}

describe("provenance", () => {
  it("builds each asset plan from the same median the book stores", () => {
    for (const asset of ds.assets.filter((item) => item.id !== "tajo-sur")) {
      const basis = planBasis(ds, asset.id);
      expect(basis).not.toBeNull();
      expect(basis!.monthCents).toBe(asset.budgetCentsPerMonth);
      const full = ds.daily.find((row) => row.assetId === asset.id && row.date < DEMO_TODAY && row.settledSlots === 96);
      expect(full).toBeTruthy();
      expect(full!.budgetCents).toBe(Math.round(basis!.monthCents / 30));
      const today = ds.daily.find((row) => row.assetId === asset.id && row.date === DEMO_TODAY);
      expect(today).toBeTruthy();
      const fraction = today!.settledSlots > 0 ? today!.settledSlots / 96 : 1;
      expect(today!.budgetCents).toBe(Math.round((basis!.monthCents / 30) * fraction));
    }
  });

  it("puts the displayed plan in the popover and keeps confidence a named state", () => {
    const day = ds.daily.find((row) => row.assetId === "lechfeld-1" && row.date === "2026-11-16")!;
    const why = whyFor(q, "lechfeld-1", day.date, day.date);
    const fact = planFact({
      ds,
      locale: "en-GB",
      planCents: day.budgetCents,
      assetIds: ["lechfeld-1"],
      windowLabel: day.date,
      partial: false,
      whyHref: why.href,
      whyLabel: why.label,
    });
    expect(fact.amount).toBe(formatEUR(day.budgetCents, "en-GB", 0));
    expect(fact.inputs.find((row) => row.label === "Month plan")?.value).toBe(formatEUR(ds.assets.find((asset) => asset.id === "lechfeld-1")!.budgetCentsPerMonth, "en-GB", 0));
    expect(fact.confidence).toBe("Firm");
    expect(fact.whyHref).toContain("/assets/lechfeld-1/why");
    expect(fact.whyHref).toContain("compare=forecast");
    noPercent(fact);
  });

  it("marks a window that includes the demo day as partial", () => {
    const rows = ds.daily.filter((row) => row.assetId === "lechfeld-1" && row.date >= "2026-11-13" && row.date <= DEMO_TODAY);
    const planCents = rows.reduce((sum, row) => sum + row.budgetCents, 0);
    const fact = planFact({
      ds,
      locale: "en-GB",
      planCents,
      assetIds: ["lechfeld-1"],
      windowLabel: "2026-11-13 to 2026-11-19",
      partial: true,
      whyHref: "/assets/lechfeld-1/why",
      whyLabel: "Open the Why view",
    });
    expect(fact.confidence).toBe("Partial");
    expect(fact.amount).toBe(formatEUR(planCents, "en-GB", 0));
    const today = rows.find((row) => row.date === DEMO_TODAY)!;
    expect(fact.inputs.find((row) => row.label === "19 Nov settled")?.value).toBe(`${today.settledSlots} of 96 slots`);
    noPercent(fact);
  });

  it("uses the stored morning forecast, and sends a future day to the settled Why view", () => {
    const day = ds.forecastDaily.find((row) => row.assetId === "lechfeld-1" && row.date === "2026-11-20")!;
    const weather = ds.weatherDaily.find((row) => row.country === "DE" && row.date === "2026-11-20")!;
    const why = whyFor(q, "lechfeld-1", "2026-11-20", "2026-11-20");
    expect(why.href).toContain("to=2026-11-19");
    expect(why.href).not.toContain("from=2026-11-20");
    expect(why.label).toMatch(/settled/);
    const fact = forecastFact({
      locale: "en-GB",
      cents: day.totalCents,
      windowLabel: "20 Nov 2026",
      forward: true,
      whyHref: why.href,
      whyLabel: why.label,
      windFcMw: weather.windFcMw,
      solarFcMw: weather.solarFcMw,
    });
    expect(fact.amount).toBe(formatEUR(day.totalCents, "en-GB", 0));
    expect(fact.confidence).toBe("Forward");
    expect(fact.inputs.find((row) => row.label === "Wind forecast")?.value).toBe(`${formatNumber(weather.windFcMw, "en-GB", 0)} MW`);
    expect(fact.inputs.find((row) => row.label === "Solar forecast")?.value).toBe(`${formatNumber(weather.solarFcMw, "en-GB", 0)} MW`);
    noPercent(fact);
  });

  it("repeats the bid range stored on the request", () => {
    const item = ds.approvals.find((row) => row.id === "apr-puglia-cycles")!;
    const fact = bidFact({
      locale: "en-GB",
      item,
      timeZone: "Europe/Rome",
      whyHref: "/assets/puglia-nord/why",
      whyLabel: "Open the Why view",
    });
    expect(fact.amount).toBe(`${formatEUR(item.expectedCents[0], "en-GB", 0)} to ${formatEUR(item.expectedCents[1], "en-GB", 0)}`);
    expect(fact.confidence).toBe("Open");
    expect(fact.inputs.find((row) => row.label === "Request")?.value).toBe(item.action);
    const expired = ds.approvals.find((row) => row.id === "apr-lechfeld-alarm")!;
    const closed = bidFact({
      locale: "en-GB",
      item: expired,
      timeZone: "Europe/Berlin",
      whyHref: "/assets/lechfeld-1/why",
      whyLabel: "Open the Why view",
    });
    expect(closed.confidence).toBe("Closed");
    noPercent(fact);
    noPercent(closed);
  });
});
