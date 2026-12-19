"use client";

import { useMemo, useState } from "react";
import { AiMark } from "@/components/ai-mark";
import { DispatchTimeline, type TimelinePoint } from "@/components/charts";
import { formatEUR, type Locale } from "@/lib/format";
import { forecastFact, offerFact } from "@/lib/provenance";
import { formatClock, formatStamp } from "@/lib/time";
import type { Decision, DispatchInterval, MarketPrice, WeatherDriver } from "@/lib/types";
import { slotStory } from "@/lib/story";

export function DayExplorer({
  intervals,
  prices,
  weather,
  decisions,
  timeZone,
  locale,
  forecast,
  whyHref,
  whyLabel,
}: {
  intervals: DispatchInterval[];
  prices: MarketPrice[];
  weather: WeatherDriver[];
  decisions: Decision[];
  timeZone: string;
  locale: Locale;
  forecast: boolean;
  whyHref: string;
  whyLabel: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const priceByTs = useMemo(() => new Map(prices.map((price) => [price.ts, price])), [prices]);
  const points: TimelinePoint[] = intervals.map((interval) => {
    const price = priceByTs.get(interval.ts);
    const hour = weather.find((item) => interval.ts >= item.ts && Date.parse(interval.ts) - Date.parse(item.ts) < 3_600_000) ?? null;
    const story = slotStory(interval, timeZone, hour, locale);
    return {
      label: formatClock(interval.ts, timeZone),
      ts: interval.ts,
      da: price?.daEurMwh ?? interval.daEurMwh,
      id: price?.idVwapEurMwh ?? null,
      charge: interval.quality === "ok" && interval.powerKw < 0 ? interval.powerKw / 1000 : 0,
      discharge: interval.quality === "ok" && interval.powerKw > 0 ? interval.powerKw / 1000 : 0,
      soc: interval.quality === "delayed" ? null : Math.round(interval.socPct),
      story,
      powerKw: interval.powerKw,
    };
  });
  const decision = decisions.find((item) => selected && selected >= item.ts && selected <= item.endTs) ?? decisions.find((item) => item.ts === selected);

  return (
    <div className="grid gap-3">
      {forecast && <p className="text-[12px] text-needs">Forecast — this day has not settled. The chart is the morning expectation, not a result.</p>}
      <DispatchTimeline points={points} onSelect={setSelected} selected={selected} />
      {!selected && <p className="text-[12px] text-muted-foreground">Click anywhere on the chart to see what the battery did in that quarter-hour, and why.</p>}
      <Lane intervals={intervals} weather={weather} timeZone={timeZone} />
      {selected && !decision && (
        <aside className="appear rounded-[8px] border border-border bg-muted/50 px-4 py-3" aria-live="polite">
          <p className="label">{points.find((p) => p.ts === selected)?.label}</p>
          <p className="mt-1">{points.find((p) => p.ts === selected)?.story}</p>
          <p className="mt-1 text-[12px] text-muted-foreground">No trade decision was logged in this quarter-hour.</p>
        </aside>
      )}
      {decision && (
        <aside className="card appear p-5" aria-live="polite">
          <p className="label">Trade decision</p>
          <h3 className="item-title">{decision.action === "hold" ? "Held" : decision.action === "charge" ? "Charged" : "Discharged"}</h3>
          <p className="mt-1">{decision.reason}</p>
          {decision.alternative && (
            <p className="mt-2 flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
              Alternative considered: {decision.alternative.label}, expected
              <span className="inline-flex items-center gap-1">
                <span className="num text-foreground">{formatEUR(decision.alternative.expectedCents, locale, 0)}</span>
                <AiMark
                  fact={offerFact({
                    locale,
                    expectedCents: decision.alternative.expectedCents,
                    when: formatStamp(decision.ts, timeZone),
                    offer: decision.drivers[0]?.valueText,
                    whyHref,
                    whyLabel,
                  })}
                />
              </span>
              .
            </p>
          )}
          <p className="mt-2 flex items-center gap-1 text-[12px]">
            Result{" "}
            {forecast ? (
              <span className="inline-flex items-center gap-1">
                <span className="num">{formatEUR(decision.revenueCents, locale, 0)}</span>
                <AiMark
                  fact={forecastFact({
                    locale,
                    cents: decision.revenueCents,
                    windowLabel: formatStamp(decision.ts, timeZone),
                    forward: true,
                    whyHref,
                    whyLabel,
                    subject: "Forecast result",
                    spoken: "forecast result",
                  })}
                />
              </span>
            ) : (
              <span className="num">{formatEUR(decision.revenueCents, locale, 0)}</span>
            )}
          </p>
          <a className="mt-2 inline-block text-[12px] link" href={`/assets/${decision.assetId}/log?focus=${decision.id}`}>
            Open in the audit log
          </a>
        </aside>
      )}
    </div>
  );
}

function Lane({
  intervals,
  weather,
  timeZone,
}: {
  intervals: DispatchInterval[];
  weather: WeatherDriver[];
  timeZone: string;
}) {
  const maxWind = Math.max(1, ...weather.map((item) => Math.max(item.windActMw, item.windFcMw)));
  return (
    <div className="grid gap-2 text-[11px] text-muted-foreground">
      <LaneRow
        label="Reserved"
        summary={`${intervals.filter((interval) => interval.reservedKw.afrrPos + interval.reservedKw.afrrNeg + interval.reservedKw.fcr > 0).length} quarter-hours with a reserve`}
      >
        {intervals.map((interval) => {
          const kw = interval.reservedKw.afrrPos + interval.reservedKw.afrrNeg + interval.reservedKw.fcr;
          const title = kw ? `Reserved ${Math.round(kw / 1000)} MW` : "No reserve";
          return <i key={interval.ts} title={title} className="h-3 flex-1" style={{ background: kw ? "var(--series-cap)" : "var(--muted)", opacity: kw ? 0.3 + Math.min(kw / 20000, 0.7) : 1 }} />;
        })}
      </LaneRow>
      <LaneRow
        label="Available"
        summary={`${intervals.filter((interval) => interval.outageReason).length} quarter-hours offline`}
      >
        {intervals.map((interval) => (
          <i
            key={interval.ts}
            title={interval.outageReason ? interval.outageReason : `${Math.round(interval.availableKw / 1000)} MW`}
            className="h-3 flex-1"
            style={{
              background: interval.outageReason ? "repeating-linear-gradient(135deg, var(--idle), var(--idle) 2px, transparent 2px, transparent 4px)" : "var(--series-da)",
              opacity: interval.availableKw > 0 ? 0.45 : 0.9,
            }}
          />
        ))}
      </LaneRow>
      <LaneRow label="Wind" summary={`Wind through the day, peak ${Math.round(maxWind)} MW`}>
        {weather.map((item) => (
          <i key={item.ts} title={`${formatClock(item.ts, timeZone)} wind ${Math.round(item.windActMw)} MW actual, ${Math.round(item.windFcMw)} forecast`} className="h-3 flex-1 bg-charge" style={{ opacity: 0.25 + (item.windActMw / maxWind) * 0.75 }} />
        ))}
      </LaneRow>
    </div>
  );
}

function LaneRow({ label, summary, children }: { label: string; summary: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0">{label}</span>
      <div className="flex min-w-0 flex-1 gap-px" role="img" aria-label={`${label}. ${summary}`}>
        {children}
      </div>
    </div>
  );
}
