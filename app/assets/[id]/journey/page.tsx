import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { JourneyScreen } from "@/components/screens/journey-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findAsset } from "@/lib/page-model";
import { pageMeta } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return pageMeta(`/assets/${id}/journey`, `${findAsset(getDataset(), id)?.name ?? id}: Go-live`);
}

export default async function JourneyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findAsset(getDataset(), id)) notFound();
  return (
    <Live screen="journey">
      <JourneyScreen id={id} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
