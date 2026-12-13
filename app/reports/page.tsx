import { Live } from "@/components/live";
import { ReportsScreen } from "@/components/screens/reports-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";

export default function ReportsPage() {
  return (
    <Live screen="reports">
      <ReportsScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
