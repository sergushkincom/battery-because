import { AssetTabs } from "@/components/asset-tabs";
import { notFound } from "next/navigation";
import { ControlDesk } from "@/components/control-desk";
import type { Dataset } from "@/lib/mock/generate";
import { findAsset, linkTo } from "@/lib/page-model";
import { whyFor } from "@/lib/provenance";
import type { ViewQuery } from "@/lib/query";
import { MAINTENANCE_START, FORECAST_END, offsetHours, slotIso } from "@/lib/time";

export function ControlScreen({ id, ds, q }: { id: string; ds: Dataset; q: ViewQuery }) {
  const asset = findAsset(ds, id);
  if (!asset) notFound();
  const start = slotIso(MAINTENANCE_START, 0, offsetHours(asset.country, MAINTENANCE_START));
  const end = slotIso(FORECAST_END, 0, offsetHours(asset.country, FORECAST_END));
  const slots = ds.forecastIntervals
    .filter((row) => row.assetId === asset.id && row.ts >= start && row.ts < end)
    .map((row) => ({ ts: row.ts, revenueCents: row.revenueCents }));
  const rules = ds.rules.filter((rule) => rule.assetId === asset.id);
  const approvals = ds.approvals.filter((item) => item.assetId === asset.id);
  const why = whyFor(q, asset.id, "2026-11-23", "2026-11-23");

  return (
    <div className="grid gap-4">
      <header>
        <p className="text-[12px] text-muted-foreground">{asset.name}</p>
        <h1 className="page-title">Autonomy and control</h1>
      </header>
      <AssetTabs assetId={asset.id} active="control" href={(path) => linkTo(q, path)} />
      <p className="text-[12px] text-muted-foreground">Settled history, with forecast slots used only to price a maintenance window.</p>
      <ControlDesk asset={asset} rules={rules} approvals={approvals} slots={slots} role={q.role} locale={q.locale} timeZone={asset.timezone} whyHref={why.href} whyLabel={why.label} />
    </div>
  );
}
