import { Live } from "@/components/live";
import { OpsScreen } from "@/components/screens/ops-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";

export default function OpsPage() {
  return (
    <Live screen="ops">
      <OpsScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
