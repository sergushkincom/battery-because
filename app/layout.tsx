import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Suspense } from "react";
import { DemoProvider } from "@/components/demo-store";
import { SearchParamsBridge } from "@/components/search-params-bridge";
import { Shell } from "@/components/shell";
import { getDataset } from "@/lib/mock/generate";
import { REPORTS } from "@/lib/reports";
import { pageMeta, SITE_ORIGIN } from "@/lib/site";
import { formatDayShort } from "@/lib/time";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const dynamic = "force-static";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Because — battery revenue, with the reason",
  description: "A console for owners and operators of grid-scale batteries. Every number comes with a reason.",
  ...pageMeta("/"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ds = getDataset();
  const assets = ds.portfolios.flatMap((portfolio) =>
    portfolio.assetIds.map((id) => {
      const asset = ds.assets.find((item) => item.id === id)!;
      return { id: asset.id, name: asset.name, portfolioId: portfolio.id };
    }),
  );
  const pending = ds.approvals.filter((item) => item.state === "pending").length;

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("because-theme");var role=new URLSearchParams(location.search).get("role");var dark=t?t==="dark":role==="operator";if(dark)document.documentElement.classList.add("dark");}catch(e){}`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var p=new URLSearchParams(location.search);function g(k){return p.get(k)||""}var role=g("role")||"owner";var portfolio=g("portfolio")||(role==="stadtwerk"?"elbe":"kestrel");var period=g("period")||"7d";var loc=g("loc")||"en-GB";var audience=g("audience")||"investor";var extra=["date","from","to","compare","focus","q","asset"].some(function(k){return !!p.get(k)});if(role!=="owner"||portfolio!=="kestrel"||period!=="7d"||loc!=="en-GB"||audience!=="investor"||extra)document.documentElement.classList.add("query-wait");}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <noscript>
          <style>{`html.query-wait #content, html.query-wait #topbar { visibility: visible !important; }`}</style>
        </noscript>
        <DemoProvider>
          <Shell portfolios={ds.portfolios.map((p) => ({ id: p.id, name: p.name }))} assets={assets} pendingSeed={pending} reports={REPORTS.map((r) => ({ id: r.id, label: r.label, range: `${formatDayShort(r.from)} – ${formatDayShort(r.to)}` }))}>
            {children}
          </Shell>
          <Suspense fallback={null}>
            <SearchParamsBridge />
          </Suspense>
        </DemoProvider>
      </body>
    </html>
  );
}
