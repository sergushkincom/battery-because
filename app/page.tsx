import { Live } from "@/components/live";
import { PortfolioScreen } from "@/components/screens/portfolio-screen";
import { BAKED_QUERY } from "@/lib/baked";
import { getDataset } from "@/lib/mock/generate";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta("/");

export default function PortfolioPage() {
  return (
    <Live screen="portfolio">
      <PortfolioScreen ds={getDataset()} q={BAKED_QUERY} />
    </Live>
  );
}
