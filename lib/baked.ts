import type { ViewQuery } from "./query";
import { resolvedDate } from "./page-model";

/** The query baked into the static HTML: owner, Kestrel, 7 days, English. */
export const BAKED_QUERY: ViewQuery = {
  role: "owner",
  portfolio: "kestrel",
  period: "7d",
  locale: "en-GB",
  audience: "investor",
};

export type ScreenId =
  | "portfolio"
  | "assets"
  | "markets"
  | "ops"
  | "log"
  | "reports"
  | "report"
  | "asset"
  | "why"
  | "control"
  | "journey"
  | "asset-log";

const DEFAULT_DATE = resolvedDate(BAKED_QUERY);

/**
 * True when the static HTML already matches this URL, including an explicit
 * default (period=7d, the baked asset day) that does not change the picture.
 */
export function matchesBaked(screen: ScreenId, q: ViewQuery): boolean {
  if (q.role !== BAKED_QUERY.role || q.portfolio !== BAKED_QUERY.portfolio || q.period !== BAKED_QUERY.period || q.locale !== BAKED_QUERY.locale) return false;
  if (q.audience !== "investor") return false;
  if (q.from || q.to || q.compare || q.focus || q.q) return false;
  if (q.asset && (screen === "markets" ? q.asset !== "DE" : screen === "report")) return false;
  if (q.date && q.date !== DEFAULT_DATE && (screen === "asset" || screen === "markets")) return false;
  return true;
}
