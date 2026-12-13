"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AssetsScreen } from "@/components/screens/assets-screen";
import { AssetDayScreen } from "@/components/screens/asset-day-screen";
import { AssetLogScreen } from "@/components/screens/asset-log-screen";
import { ControlScreen } from "@/components/screens/control-screen";
import { JourneyScreen } from "@/components/screens/journey-screen";
import { LogScreen } from "@/components/screens/log-screen";
import { MarketsScreen } from "@/components/screens/markets-screen";
import { OpsScreen } from "@/components/screens/ops-screen";
import { PortfolioScreen } from "@/components/screens/portfolio-screen";
import { ReportScreen } from "@/components/screens/report-screen";
import { ReportsScreen } from "@/components/screens/reports-screen";
import { WhyScreen } from "@/components/screens/why-screen";
import type { ScreenId } from "@/lib/baked";
import type { Dataset } from "@/lib/mock/generate";
import { resolvedDate } from "@/lib/page-model";
import type { ViewQuery } from "@/lib/query";
import { COUNTRIES } from "@/lib/time";
import type { Country } from "@/lib/types";

export interface ReplayProps {
  screen: ScreenId;
  q: ViewQuery;
}

const memory = new Map<string, Dataset>();
let slimPromise: Promise<Dataset> | null = null;

function loadSlim(): Promise<Dataset> {
  const cached = memory.get("slim");
  if (cached) return Promise.resolve(cached);
  slimPromise ??= fetch("/book-slim.json").then(async (response) => {
    if (!response.ok) throw new Error("The static book failed to load.");
    const data = (await response.json()) as Dataset;
    memory.set("slim", data);
    return data;
  });
  return slimPromise;
}

async function loadJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Missing static book ${url}`);
  return response.json() as Promise<T>;
}

function countryOf(q: ViewQuery): Country {
  return COUNTRIES.includes(q.asset as Country) ? (q.asset as Country) : "DE";
}

function loadBook(screen: ScreenId, id: string, q: ViewQuery): Promise<Dataset> {
  if (screen === "asset") {
    const date = resolvedDate(q);
    const key = `asset:${id}:${date}`;
    const cached = memory.get(key);
    if (cached) return Promise.resolve(cached);
    return Promise.all([loadSlim(), loadJson<Partial<Dataset>>(`/days/${id}/${date}.json`)]).then(([slim, day]) => {
      const book = { ...slim, ...day };
      memory.set(key, book);
      return book;
    });
  }
  if (screen === "markets") {
    const date = resolvedDate(q);
    const country = countryOf(q);
    const key = `market:${country}:${date}`;
    const cached = memory.get(key);
    if (cached) return Promise.resolve(cached);
    return Promise.all([loadSlim(), loadJson<Partial<Dataset>>(`/markets/${country}/${date}.json`)]).then(([slim, day]) => {
      const book = { ...slim, ...day };
      memory.set(key, book);
      return book;
    });
  }
  return loadSlim();
}

function cacheKey(screen: ScreenId, id: string, q: ViewQuery): string {
  if (screen === "asset") return `asset:${id}:${resolvedDate(q)}`;
  if (screen === "markets") return `market:${countryOf(q)}:${resolvedDate(q)}`;
  return "slim";
}

export function Replay({ screen, q }: ReplayProps) {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const period = typeof params.period === "string" ? params.period : "";
  const key = cacheKey(screen, id, q);
  const cached = memory.get(key) ?? null;
  const [shownKey, setShownKey] = useState(key);
  const [ds, setDs] = useState<Dataset | null>(cached);
  if (shownKey !== key) {
    setShownKey(key);
    setDs(memory.get(key) ?? null);
  }

  useEffect(() => {
    if (memory.has(key)) return;
    let cancel = false;
    loadBook(screen, id, q).then((book) => {
      if (!cancel) setDs(book);
    });
    return () => {
      cancel = true;
    };
  }, [screen, id, q, key]);

  useLayoutEffect(() => {
    if (ds) document.documentElement.classList.remove("query-wait");
  }, [ds]);

  if (!ds) return null;
  switch (screen) {
    case "portfolio":
      return <PortfolioScreen ds={ds} q={q} />;
    case "assets":
      return <AssetsScreen ds={ds} q={q} />;
    case "markets":
      return <MarketsScreen ds={ds} q={q} />;
    case "ops":
      return <OpsScreen ds={ds} q={q} />;
    case "log":
      return <LogScreen ds={ds} q={q} />;
    case "reports":
      return <ReportsScreen ds={ds} q={q} />;
    case "report":
      return <ReportScreen ds={ds} q={q} periodId={period} />;
    case "asset":
      return <AssetDayScreen ds={ds} q={q} id={id} />;
    case "why":
      return <WhyScreen ds={ds} q={q} id={id} />;
    case "control":
      return <ControlScreen ds={ds} q={q} id={id} />;
    case "journey":
      return <JourneyScreen ds={ds} q={q} id={id} />;
    case "asset-log":
      return <AssetLogScreen ds={ds} q={q} id={id} />;
  }
}
