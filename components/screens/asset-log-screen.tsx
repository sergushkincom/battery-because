import { notFound } from "next/navigation";
import { LogMerge } from "@/components/log-merge";
import { AssetTabs } from "@/components/asset-tabs";
import type { Dataset } from "@/lib/mock/generate";
import { findAsset, linkTo } from "@/lib/page-model";
import type { ViewQuery } from "@/lib/query";

export function AssetLogScreen({ id, ds, q }: { id: string; ds: Dataset; q: ViewQuery }) {
  const asset = findAsset(ds, id);
  if (!asset) notFound();
  return (
    <LogMerge
      seed={ds.audit.filter((row) => row.assetId === asset.id)}
      assets={[{ id: asset.id, name: asset.name, timezone: asset.timezone }]}
      locale={q.locale}
      title={`${asset.name} audit log`}
      intro="What the system did, what a person changed, and why."
      assetId={asset.id}
      nav={<AssetTabs assetId={asset.id} active="log" href={(path) => linkTo(q, path)} />}
      query={q}
    />
  );
}
