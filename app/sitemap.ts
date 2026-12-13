import type { MetadataRoute } from "next";
import { ASSETS } from "@/lib/mock/assets";
import { REPORTS } from "@/lib/reports";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/assets",
    "/markets",
    "/ops",
    "/log",
    "/reports",
    ...ASSETS.flatMap((asset) => [
      `/assets/${asset.id}`,
      `/assets/${asset.id}/why`,
      `/assets/${asset.id}/control`,
      `/assets/${asset.id}/log`,
      `/assets/${asset.id}/journey`,
    ]),
    ...REPORTS.map((period) => `/reports/${period.id}`),
  ];
  return paths.map((path) => ({
    url: path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${path}`,
  }));
}
