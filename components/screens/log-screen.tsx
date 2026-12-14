import { LogMerge } from "@/components/log-merge";
import type { Dataset } from "@/lib/mock/generate";
import type { ViewQuery } from "@/lib/query";

export function LogScreen({ ds, q }: { ds: Dataset; q: ViewQuery }) {
  return (
    <LogMerge
      seed={ds.audit}
      assets={ds.assets.map((asset) => ({ id: asset.id, name: asset.name, timezone: asset.timezone }))}
      locale={q.locale}
      title="Audit log"
      intro="Every bid, dispatch, override, approval and alert, with the reason and the state."
      query={q}
    />
  );
}
