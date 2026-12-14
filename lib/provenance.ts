import { formatEUR, formatNumber, type Locale } from "./format";
import { BUDGET_FACTOR } from "./mock/assets";
import type { Dataset } from "./mock/generate";
import { linkTo } from "./page-model";
import type { ViewQuery } from "./query";
import { addDays, DEMO_NOW, DEMO_TODAY, formatDay, formatStamp, SEED } from "./time";
import type { ApprovalRequest } from "./types";

/**
 * Where a machine-made number came from.
 * Confidence is a named state. This console does not show a confidence percentage.
 * Every figure is taken from the seeded book. The run line says so.
 */

export type MadeKind = "plan" | "forecast" | "bid" | "benchmark";

export const CONFIDENCE_STATES = [
  "Firm",
  "Partial",
  "Forward",
  "Morning book",
  "Open",
  "Closed",
  "Refused",
  "Hindsight",
  "Decided",
] as const;

export type ConfidenceState = (typeof CONFIDENCE_STATES)[number];

export interface MadeFact {
  kind: MadeKind;
  /** Visible name, such as "Plan". */
  subject: string;
  /** Spoken name inside the button label, such as "plan". */
  spoken: string;
  /** The same formatted amount the page shows. */
  amount: string;
  inputs: { label: string; value: string }[];
  method: string;
  ranAt: string;
  confidence: ConfidenceState;
  confidenceNote: string;
  whyHref: string;
  whyLabel: string;
}

export const DEMO_CLOCK = "19 Nov 2026, 14:05 Europe/Berlin";

const PLAN_METHOD =
  "Median settled day before 19 Nov 2026, times 30, times the asset's budget factor. Each day is that month plan divided by 30, times the slots that settled out of 96.";

const FORECAST_METHOD =
  "Day-ahead prices from the wind and solar forecast. State of charge is carried forward. Intraday is off. Reserves stay on.";

const BENCHMARK_METHOD = "Same battery on the settled prices, with perfect hindsight, then 80%.";

export interface PlanBasis {
  assetId: string;
  days: number;
  medianCents: number;
  factor: number;
  monthCents: number;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function formatMw(value: number, locale: Locale): string {
  return formatNumber(value, locale, Number.isInteger(value) ? 0 : 1);
}

function ran(detail: string): string {
  return `${detail} Demo book, seed ${SEED}. Not a live call. Clock ${DEMO_CLOCK}.`;
}

/** Why for a settled window. A future day has no settled bridge, so the link opens the latest settled book. */
export function whyFor(q: ViewQuery, assetId: string, from: string, to: string): { href: string; label: string } {
  const forward = from > DEMO_TODAY;
  const settledTo = to > DEMO_TODAY ? DEMO_TODAY : to;
  const settledFrom = forward ? addDays(DEMO_TODAY, -6) : from;
  return {
    href: linkTo(q, `/assets/${assetId}/why`, { from: settledFrom, to: settledTo, compare: "forecast" }),
    label: forward ? "Open the Why view for the settled book" : "Open the Why view",
  };
}

export function planBasis(ds: Dataset, assetId: string): PlanBasis | null {
  const days = ds.daily.filter((row) => row.assetId === assetId && row.trading && row.date < DEMO_TODAY);
  if (!days.length) return null;
  const medianCents = median(days.map((row) => row.totalCents));
  const factor = BUDGET_FACTOR[assetId] ?? 1;
  return {
    assetId,
    days: days.length,
    medianCents,
    factor,
    monthCents: Math.round(medianCents * 30 * factor),
  };
}

function planConfidence(partial: boolean): { confidence: ConfidenceState; confidenceNote: string } {
  if (partial) {
    return {
      confidence: "Partial",
      confidenceNote: "This window includes 19 Nov, settled only through 14:05. That day's plan is its share of 96 slots.",
    };
  }
  return {
    confidence: "Firm",
    confidenceNote: "Every day in this window was fully settled before the console clock.",
  };
}

export function planFact(opts: {
  ds: Dataset;
  locale: Locale;
  planCents: number;
  assetIds: string[];
  windowLabel: string;
  partial: boolean;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.planCents, opts.locale, 0);
  const inputs: MadeFact["inputs"] = [{ label: "Window", value: opts.windowLabel }];
  if (opts.assetIds.length === 1) {
    const basis = planBasis(opts.ds, opts.assetIds[0]);
    if (basis) {
      inputs.push(
        { label: "Median settled day", value: formatEUR(basis.medianCents, opts.locale, 0) },
        { label: "Days in the median", value: formatNumber(basis.days, opts.locale, 0) },
        { label: "Budget factor", value: `× ${formatNumber(basis.factor, opts.locale, 2)}` },
        { label: "Month plan", value: formatEUR(basis.monthCents, opts.locale, 0) },
      );
    }
  } else if (opts.assetIds.length > 1) {
    const names = opts.assetIds
      .map((id) => opts.ds.assets.find((asset) => asset.id === id)?.name)
      .filter((name): name is string => Boolean(name));
    inputs.push({ label: "Assets", value: names.join(", ") });
  }
  if (opts.partial) {
    const slots = opts.assetIds
      .map((id) => opts.ds.daily.find((row) => row.assetId === id && row.date === DEMO_TODAY)?.settledSlots)
      .filter((value): value is number => value != null);
    if (slots.length && slots.every((value) => value === slots[0])) {
      inputs.push({ label: "19 Nov settled", value: `${formatNumber(slots[0], opts.locale, 0)} of 96 slots` });
    }
  }
  const state = planConfidence(opts.partial);
  return {
    kind: "plan",
    subject: "Plan",
    spoken: "plan",
    amount,
    inputs,
    method: PLAN_METHOD,
    ranAt: ran("The plan is fixed when the book is built."),
    ...state,
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function dayPlanFact(opts: {
  locale: Locale;
  cents: number;
  date: string;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.cents, opts.locale, 0);
  const partial = opts.date === DEMO_TODAY;
  const state = planConfidence(partial);
  return {
    kind: "plan",
    subject: "Day plan",
    spoken: "day plan",
    amount,
    inputs: [{ label: "Day", value: formatDay(opts.date) }],
    method: PLAN_METHOD,
    ranAt: ran("The plan is fixed when the book is built."),
    ...state,
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function forecastFact(opts: {
  locale: Locale;
  cents: number;
  windowLabel: string;
  forward: boolean;
  whyHref: string;
  whyLabel: string;
  windFcMw?: number;
  solarFcMw?: number;
  subject?: string;
  spoken?: string;
}): MadeFact {
  const amount = formatEUR(opts.cents, opts.locale, 0);
  const inputs: MadeFact["inputs"] = [{ label: "Window", value: opts.windowLabel }];
  if (opts.windFcMw != null) inputs.push({ label: "Wind forecast", value: `${formatNumber(opts.windFcMw, opts.locale, 0)} MW` });
  if (opts.solarFcMw != null) inputs.push({ label: "Solar forecast", value: `${formatNumber(opts.solarFcMw, opts.locale, 0)} MW` });
  return {
    kind: "forecast",
    subject: opts.subject ?? (opts.forward ? "Forecast" : "Morning forecast"),
    spoken: opts.spoken ?? (opts.forward ? "forecast" : "morning forecast"),
    amount,
    inputs,
    method: FORECAST_METHOD,
    ranAt: ran("The morning forecast is already in the book."),
    confidence: opts.forward ? "Forward" : "Morning book",
    confidenceNote: opts.forward
      ? "This day has not settled. The figure is the morning expectation, not a meter reading."
      : "Stored beside the settled day as the morning expectation.",
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function maintenanceFact(opts: {
  locale: Locale;
  cents: number;
  slots: number;
  lostMw: number;
  powerMw: number;
  forward: boolean;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.cents, opts.locale, 0);
  return {
    kind: "forecast",
    subject: "Maintenance forecast",
    spoken: "maintenance forecast",
    amount,
    inputs: [
      { label: "Slots in the window", value: formatNumber(opts.slots, opts.locale, 0) },
      { label: "Power offline", value: `${formatMw(opts.lostMw, opts.locale)} of ${formatMw(opts.powerMw, opts.locale)} MW` },
    ],
    method: "Sum of the forecast revenue in those slots, times the share of power taken offline.",
    ranAt: ran("Priced from the forecast slots already in the book."),
    confidence: opts.forward ? "Forward" : "Morning book",
    confidenceNote: opts.forward
      ? "The window is still ahead of the console clock."
      : "The slots are the morning forecast, including where the day has since settled.",
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function shiftFact(opts: {
  locale: Locale;
  saveCents: number;
  currentCents: number;
  otherCents: number;
  forward: boolean;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.saveCents, opts.locale, 0);
  return {
    kind: "forecast",
    subject: "Cheaper window",
    spoken: "cheaper window",
    amount,
    inputs: [
      { label: "This window", value: formatEUR(opts.currentCents, opts.locale, 0) },
      { label: "Other window", value: formatEUR(opts.otherCents, opts.locale, 0) },
      { label: "Difference", value: amount },
    ],
    method: "Both windows are priced from the same forecast slots. The difference is what the move would keep.",
    ranAt: ran("Priced from the forecast slots already in the book."),
    confidence: opts.forward ? "Forward" : "Morning book",
    confidenceNote: "A comparison of two forecast windows, not a settled result.",
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function benchmarkFact(opts: {
  locale: Locale;
  cents: number;
  windowLabel: string;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.cents, opts.locale, 0);
  return {
    kind: "benchmark",
    subject: "Market benchmark",
    spoken: "market benchmark",
    amount,
    inputs: [{ label: "Window", value: opts.windowLabel }],
    method: BENCHMARK_METHOD,
    ranAt: ran("The benchmark is computed with the book."),
    confidence: "Hindsight",
    confidenceNote: "It sees the settled prices. It is not a meter reading and not the morning forecast.",
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function bidFact(opts: {
  locale: Locale;
  item: Pick<ApprovalRequest, "action" | "expectedCents" | "createdAt" | "deadline" | "state">;
  timeZone: string;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const [low, high] = opts.item.expectedCents;
  const amount = `${formatEUR(low, opts.locale, 0)} to ${formatEUR(high, opts.locale, 0)}`;
  const opened = formatStamp(opts.item.createdAt, opts.timeZone);
  const gate = formatStamp(opts.item.deadline, opts.timeZone);
  const open = opts.item.state === "pending" && opts.item.deadline > DEMO_NOW;
  const decided = opts.item.state === "approved" || opts.item.state === "rejected";
  const confidence: ConfidenceState = open ? "Open" : decided ? "Decided" : "Closed";
  const confidenceNote = open
    ? "The gate is still ahead of 14:05. The book stores a range, not a point."
    : opts.item.state === "expired"
      ? "The gate passed with no approval, so the system kept the safe default."
      : opts.item.state === "approved"
        ? "A person approved this request."
        : opts.item.state === "rejected"
          ? "A person rejected this request."
          : "The gate has passed.";
  return {
    kind: "bid",
    subject: "Bid",
    spoken: "bid",
    amount,
    inputs: [
      { label: "Request", value: opts.item.action },
      { label: "Opened", value: opened },
      { label: "Gate", value: gate },
    ],
    method: "The range is the one stored on this request, priced from the forecast already in the book.",
    ranAt: ran(`Opened ${opened}.`),
    confidence,
    confidenceNote,
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function offerFact(opts: {
  locale: Locale;
  expectedCents: number;
  when: string;
  offer?: string;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.expectedCents, opts.locale, 0);
  const inputs: MadeFact["inputs"] = [{ label: "When", value: opts.when }];
  if (opts.offer) inputs.push({ label: "Offer", value: opts.offer });
  return {
    kind: "bid",
    subject: "Bid, if accepted",
    spoken: "bid",
    amount,
    inputs,
    method: "The exchange refused the offer. This is the revenue the book expected if the offer had stood.",
    ranAt: ran(`Logged ${opts.when}.`),
    confidence: "Refused",
    confidenceNote: "The offer sat outside the exchange limits, so the system held. Nothing was earned.",
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}

export function bidEffectFact(opts: {
  locale: Locale;
  effectCents: number;
  when: string;
  whyHref: string;
  whyLabel: string;
}): MadeFact {
  const amount = formatEUR(opts.effectCents, opts.locale, 0);
  return {
    kind: "bid",
    subject: "Refused bid",
    spoken: "refused bid",
    amount,
    inputs: [{ label: "When", value: opts.when }],
    method: "The exchange refused the offer. The effect is the expected revenue the book did not earn.",
    ranAt: ran(`Logged ${opts.when}.`),
    confidence: "Refused",
    confidenceNote: "A missed expectation, not a settled meter reading.",
    whyHref: opts.whyHref,
    whyLabel: opts.whyLabel,
  };
}
