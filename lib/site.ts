import type { Metadata } from "next";

export const SITE_ORIGIN = "https://because.sergushkin.dev";

const homeTitle = "Because — battery revenue, with the reason";
const description = "A console for owners and operators of grid-scale batteries. Every number comes with a reason.";
const imageAlt =
  "Because: battery revenue, with the reason. A revenue-by-market chart where the 17 November bar is annotated: inverter fault took 50 MW offline for 31 hours.";

/**
 * Title, canonical and og:url for one path. `name` is the screen as its heading says it, so a tab, a bookmark
 * and a shared link name the screen. metadataBase turns the path into an absolute URL.
 */
export function pageMeta(path: string, name?: string): Metadata {
  const title = name ? `${name} · Because` : homeTitle;
  return {
    title,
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
