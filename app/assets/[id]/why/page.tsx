import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { WhyScreen } from "@/components/screens/why-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findAsset } from "@/lib/page-model";
import { pageMeta } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return pageMeta(`/assets/${id}/why`, `${findAsset(getDataset(), id)?.name ?? id}: Why revenue changed`);
}

export default async function WhyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findAsset(getDataset(), id)) notFound();
  return (
    <Live screen="why">
      <WhyScreen id={id} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
