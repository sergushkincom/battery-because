import { Live } from "@/components/live";
import { LogScreen } from "@/components/screens/log-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta("/log", "Audit log");

export default function LogPage() {
  return (
    <Live screen="log">
      <LogScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
