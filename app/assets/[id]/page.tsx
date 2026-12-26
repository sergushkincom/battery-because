import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { AssetDayScreen } from "@/components/screens/asset-day-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findAsset } from "@/lib/page-model";
import { pageMeta } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return pageMeta(`/assets/${id}`, findAsset(getDataset(), id)?.name);
}

export default async function AssetDayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findAsset(getDataset(), id)) notFound();
  return (
    <Live screen="asset">
      <AssetDayScreen id={id} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
