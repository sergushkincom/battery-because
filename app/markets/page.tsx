import { Live } from "@/components/live";
import { MarketsScreen } from "@/components/screens/markets-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta("/markets", "Markets");

export default function MarketsPage() {
  return (
    <Live screen="markets">
      <MarketsScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
