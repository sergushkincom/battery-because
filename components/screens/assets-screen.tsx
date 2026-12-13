import { AssetTable } from "@/components/asset-table";
import type { Dataset } from "@/lib/mock/generate";
import { linkTo, portfolioExplain } from "@/lib/page-model";
import type { ViewQuery } from "@/lib/query";
import { DEMO_TODAY, addDays } from "@/lib/time";

export function AssetsScreen({ ds, q }: { ds: Dataset; q: ViewQuery }) {
  const view = portfolioExplain(ds, q);
  return (
    <div className="grid gap-4">
      <header>
        <h1 className="page-title">Assets</h1>
        <p className="text-muted-foreground">Same book, filtered to the portfolio in the header. Totals sit in the footer.</p>
      </header>
      <p className="text-[12px] text-muted-foreground">{view.window.to === DEMO_TODAY ? "Data delayed — last telemetry 14:05" : "Settled"}</p>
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
          attention: row.state === "not_live" ? "Prequalification blocked" : row.state === "below_availability" ? "Availability" : "System",
          href: linkTo(q, `/assets/${row.asset.id}`, { date: addDays(DEMO_TODAY, -1) }),
        }))}
      />
    </div>
  );
}
