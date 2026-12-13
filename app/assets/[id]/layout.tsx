import { ASSETS } from "@/lib/mock/assets";

export function generateStaticParams() {
  return ASSETS.map((asset) => ({ id: asset.id }));
}

export const dynamicParams = false;

export default function AssetLayout({ children }: { children: React.ReactNode }) {
  return children;
}
