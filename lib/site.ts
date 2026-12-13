import type { Metadata } from "next";

export const SITE_ORIGIN = "https://battery-because.pages.dev";

const title = "Because — battery revenue, with the reason";
const description = "A console for owners and operators of grid-scale batteries. Every number comes with a reason.";
const imageAlt =
  "Because: battery revenue, with the reason. A revenue-by-market chart where the 17 November bar is annotated: inverter fault took 50 MW offline for 31 hours.";

/** Canonical and og:url for one path. metadataBase turns the path into an absolute URL. */
export function pageMeta(path: string): Metadata {
  return {
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Because",
      type: "website",
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: imageAlt }],
    },
  };
}
