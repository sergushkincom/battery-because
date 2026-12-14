import Link from "next/link";
import { AiMark } from "@/components/ai-mark";
import { AssetTable } from "@/components/asset-table";
import { StackedMarkets } from "@/components/charts";
import { KpiCard } from "@/components/kpi-card";
import { StateChip } from "@/components/state-chip";
import { formatEUR, formatNumber, formatPct } from "@/lib/format";
import { marketPosition } from "@/lib/explain";
import { POSITION_LABEL } from "@/lib/labels";
import { linkTo, portfolioExplain, tradingInPortfolio } from "@/lib/page-model";
import { rollup } from "@/lib/explain";
import { benchmarkFact, planFact, whyFor } from "@/lib/provenance";
import type { Dataset } from "@/lib/mock/generate";
import type { ViewQuery } from "@/lib/query";
import { DEMO_TODAY } from "@/lib/time";

export function PortfolioScreen({ ds, q }: { ds: Dataset; q: ViewQuery }) {
  const view = portfolioExplain(ds, q);
  const metrics = rollup(view.actual);
  const position = marketPosition(metrics.totalCents, metrics.benchmarkCents);
  const trading = tradingInPortfolio(ds, q.portfolio);
  const mw = trading.reduce((sum, asset) => sum + asset.powerKw, 0) / 1000;
  const days = Math.max(1, view.actual.length / Math.max(1, trading.length));
  const perMwYear = mw > 0 ? (metrics.totalCents / 100 / mw) * (365 / days) : 0;
  const vsPlan = metrics.planCents ? ((metrics.totalCents - metrics.planCents) / Math.abs(metrics.planCents)) * 100 : 0;
  const charged = view.actual.reduce((sum, row) => sum + row.chargedMwh, 0);
  const pending = ds.approvals.filter(
    (item) => item.state === "pending" && trading.some((asset) => asset.id === item.assetId),
  ).length;
  const reason = view.explanation.sentences[0]?.text ?? view.explanation.headline;
  const portfolio = ds.portfolios.find((item) => item.id === q.portfolio) ?? ds.portfolios[0];
  const lead = [...view.rows].filter((row) => row.trading).sort((a, b) => b.metrics.planCents - a.metrics.planCents)[0];
  const why = lead ? whyFor(q, lead.asset.id, view.window.from, view.window.to) : null;
  const whyLabel = lead && trading.length > 1 ? `Open the Why view for ${lead.asset.name}` : (why?.label ?? "Open the Why view");
  const made = why
    ? {
        whyHref: why.href,
        whyLabel,
        assetIds: trading.map((asset) => asset.id),
        windowLabel: `${view.window.from} to ${view.window.to}`,
        partial: view.window.from <= DEMO_TODAY && view.window.to >= DEMO_TODAY,
      }
    : null;
  const series = groupByDate(view.actual).map((row) => ({
    label: row.date.slice(5),
    DA: row.DA / 100,
    ID: row.ID / 100,
    AFRR_CAP: row.AFRR_CAP / 100,
    AFRR_ENERGY: row.AFRR_ENERGY / 100,
    FCR: row.FCR / 100,
    IMBALANCE: row.IMBALANCE / 100,
  }));
  const countries = new Map<string, { mw: number; cents: number; live: number }>();
  for (const row of view.rows) {
    const current = countries.get(row.asset.country) ?? { mw: 0, cents: 0, live: 0 };
    current.mw += row.asset.powerKw / 1000;
    current.cents += row.metrics.totalCents;
    if (row.trading) current.live += 1;
    countries.set(row.asset.country, current);
  }

  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{portfolio.ownerName}</p>
          <h1 className="page-title">{portfolio.name}</h1>
          <p className="text-[13px] text-muted-foreground">
            {view.window.label} · {view.window.from} to {view.window.to}
          </p>
        </div>
        <DataLine today={view.window.to === DEMO_TODAY} />
      </header>
      {/* Phone: the decision waiting on a person leads at full width, the four figures sit in a 2×2 grid under it.
          From md up the order and columns are the same as before: decisions is the last card. */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5" aria-label="Portfolio figures">
        <KpiCard
          id="decisions"
          className="col-span-2 md:col-span-1 md:order-last"
          label="Open decisions"
          kind="static"
          text={String(pending)}
          locale={q.locale}
          meta={pending ? "Needs a decision" : "System running"}
          tone={pending ? "attention" : "flat"}
          reason={pending ? "A cycle-budget request is waiting on a person." : "Nothing is waiting on a person in this portfolio."}
        />
        <KpiCard
          id="revenue"
          label="Revenue"
          kind="eur"
          target={metrics.totalCents}
          locale={q.locale}
          meta={`${formatNumber(perMwYear, q.locale, 0)} €/MW/yr`}
          reason={view.explanation.headline}
        />
        <KpiCard
          id="plan"
          label="Vs plan"
          kind="signed-eur"
          target={metrics.totalCents - metrics.planCents}
          locale={q.locale}
          meta={formatPct(vsPlan)}
          tone={vsPlan >= 0 ? "up" : "down"}
          reason={reason}
          source={
            made ? (
              <>
                plan <span className="num text-foreground">{formatEUR(metrics.planCents, q.locale, 0)}</span>
                <AiMark
                  fact={planFact({
                    ds,
                    locale: q.locale,
                    planCents: metrics.planCents,
                    assetIds: made.assetIds,
                    windowLabel: made.windowLabel,
                    partial: made.partial,
                    whyHref: made.whyHref,
                    whyLabel: made.whyLabel,
                  })}
                />
              </>
            ) : null
          }
        />
        <KpiCard
          id="benchmark"
          label="Vs market"
          kind="signed-eur"
          target={metrics.totalCents - metrics.benchmarkCents}
          locale={q.locale}
          meta={POSITION_LABEL[position]}
          tone={position === "below" ? "down" : position === "above" ? "up" : "flat"}
          reason="Benchmark is a same-size battery with perfect hindsight, then 80%."
          source={
            made ? (
              <>
                benchmark <span className="num text-foreground">{formatEUR(metrics.benchmarkCents, q.locale, 0)}</span>
                <AiMark
                  fact={benchmarkFact({
                    locale: q.locale,
                    cents: metrics.benchmarkCents,
                    windowLabel: made.windowLabel,
                    whyHref: made.whyHref,
                    whyLabel: made.whyLabel,
                  })}
                />
              </>
            ) : null
          }
        />
        <KpiCard
          id="energy"
          label="Energy"
          kind="mwh"
          target={metrics.dischargedMwh}
          locale={q.locale}
          meta={`${formatNumber(charged, q.locale, 0)} MWh charged`}
          reason={`Availability ${Math.round(metrics.availabilityPct)}% · ${metrics.cycles.toFixed(1)} cycles on average.`}
        />
      </section>
      {/* Parser-blocking, so the first paint is already zero when motion is allowed. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.querySelectorAll("[data-zero]").forEach(function(node){node.textContent=node.getAttribute("data-zero");var card=node.closest("article");var reason=card&&card.querySelector(".kpi-reason");if(reason&&reason.getAttribute("data-state")==="ssr")reason.setAttribute("data-state","wait");});}}catch(e){}`,
        }}
      />
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <article className="card p-5">
          <h2 className="section-title">Revenue by market</h2>
          <p className="mb-3 text-[12px] text-muted-foreground">Euros per day. Imbalance can sit below zero.</p>
          <StackedMarkets rows={series} />
        </article>
        <article className="card p-5">
          <h2 className="section-title">By country</h2>
          <ul className="mt-3 divide-y divide-border">
            {[...countries.entries()].map(([country, item]) => (
              <li key={country} className="flex items-baseline justify-between gap-3 py-2">
                <span>
                  <span className="font-medium">{country}</span>
                  <span className="ml-2 text-[12px] text-muted-foreground">{formatNumber(item.mw, q.locale, 0)} MW</span>
                </span>
                <span className="num">{formatEUR(item.cents, q.locale, 0)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-muted-foreground">
            Tajo Sur is not in the totals.{" "}
            <Link className="link" href={linkTo(q, "/assets/tajo-sur/journey")}>
              See where it is in go-live.
            </Link>
          </p>
        </article>
      </section>
      <section>
        <h2 className="section-title mb-3">Assets</h2>
        <AssetTable
          locale={q.locale}
          rows={view.rows.map((row) => ({
            id: row.asset.id,
            name: row.asset.name,
            country: row.asset.country,
            mw: row.asset.powerKw / 1000,
            mwh: row.asset.energyKwh / 1000,
            revenueCents: row.metrics.totalCents,
            planCents: row.metrics.planCents,
            state: row.state,
            position: row.position,
            availability: row.metrics.availabilityPct,
            attention: attentionFor(ds, row.asset.id, row.state),
            href: linkTo(q, `/assets/${row.asset.id}`, { date: view.window.to === DEMO_TODAY ? addDaysSafe(DEMO_TODAY) : view.window.to }),
          }))}
        />
      </section>
      <NotifyNote role={q.role} />
      <span className="sr-only">
        <StateChip>Portfolio</StateChip>
      </span>
    </div>
  );
}

function addDaysSafe(today: string): string {
  const [y, m, d] = today.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}

function attentionFor(ds: Dataset, assetId: string, state: string): string {
  const pending = ds.approvals.find((item) => item.assetId === assetId && item.state === "pending");
  if (pending) return "Needs a decision";
  if (state === "not_live") return "Prequalification blocked";
  if (state === "below_availability") return "Availability is the reason";
  const latest = ds.audit.find((item) => item.assetId === assetId);
  return latest ? `System · ${latest.summary}` : "System";
}

function groupByDate(rows: ReturnType<typeof portfolioExplain>["actual"]) {
  const map = new Map<string, { date: string; DA: number; ID: number; AFRR_CAP: number; AFRR_ENERGY: number; FCR: number; IMBALANCE: number }>();
  for (const row of rows) {
    const current = map.get(row.date) ?? { date: row.date, DA: 0, ID: 0, AFRR_CAP: 0, AFRR_ENERGY: 0, FCR: 0, IMBALANCE: 0 };
    current.DA += row.byMarketCents.DA;
    current.ID += row.byMarketCents.ID;
    current.AFRR_CAP += row.byMarketCents.AFRR_CAP;
    current.AFRR_ENERGY += row.byMarketCents.AFRR_ENERGY;
    current.FCR += row.byMarketCents.FCR;
    current.IMBALANCE += row.byMarketCents.IMBALANCE;
    map.set(row.date, current);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function DataLine({ today }: { today: boolean }) {
  return (
    <p className={`inline-flex items-center gap-1.5 text-[12px] ${today ? "text-needs" : "text-muted-foreground"}`}>
      <span className={`size-1.5 rounded-full ${today ? "bg-accent" : "bg-up"}`} aria-hidden="true" />
      {today ? "Data delayed — last telemetry 14:05" : "Settled"}
    </p>
  );
}

function NotifyNote({ role }: { role: string }) {
  if (role === "operator") return null;
  return (
    <p className="text-[12px] text-muted-foreground">
      Days that finish well under plan are flagged on Decisions. Rules stay on this browser — nothing is emailed.
    </p>
  );
}
