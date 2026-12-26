import { Live } from "@/components/live";
import { AssetsScreen } from "@/components/screens/assets-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta("/assets", "Assets");

export default function AssetsPage() {
  return (
    <Live screen="assets">
      <AssetsScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
