import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { WhyScreen } from "@/components/screens/why-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findAsset } from "@/lib/page-model";

export default async function WhyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findAsset(getDataset(), id)) notFound();
  return (
    <Live screen="why">
      <WhyScreen id={id} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
