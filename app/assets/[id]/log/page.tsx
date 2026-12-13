import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { AssetLogScreen } from "@/components/screens/asset-log-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findAsset } from "@/lib/page-model";

export default async function AssetLogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findAsset(getDataset(), id)) notFound();
  return (
    <Live screen="asset-log">
      <AssetLogScreen id={id} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
