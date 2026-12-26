import { Live } from "@/components/live";
import { OpsScreen } from "@/components/screens/ops-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta("/ops", "Attention");

export default function OpsPage() {
  return (
    <Live screen="ops">
      <OpsScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
