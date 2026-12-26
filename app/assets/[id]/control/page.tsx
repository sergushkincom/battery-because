import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Live } from "@/components/live";
import { ControlScreen } from "@/components/screens/control-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { findAsset } from "@/lib/page-model";
import { pageMeta } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return pageMeta(`/assets/${id}/control`, `${findAsset(getDataset(), id)?.name ?? id}: Autonomy and control`);
}

export default async function ControlPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findAsset(getDataset(), id)) notFound();
  return (
    <Live screen="control">
      <ControlScreen id={id} ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
