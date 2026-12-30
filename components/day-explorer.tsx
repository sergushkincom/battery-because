"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AiMark } from "@/components/ai-mark";
import { DispatchTimeline, type TimelinePoint } from "@/components/charts";
import { Button } from "@/components/ui/button";
import {
  DAY_FILTERS,
  intervalMatches,
  matchingTimestamps,
  matchSummary,
  stepTimestamp,
  type DayFilter,
} from "@/lib/day-filter";
import { formatEUR, type Locale } from "@/lib/format";
import { forecastFact, offerFact } from "@/lib/provenance";
import { formatClock, formatStamp } from "@/lib/time";
import type { Decision, DispatchInterval, MarketPrice, WeatherDriver } from "@/lib/types";
import { slotStory } from "@/lib/story";

export function DayExplorer({
  intervals,
  forecastIntervals,
  prices,
  weather,
  decisions,
  timeZone,
  locale,
  forecast,
  whyHref,
  whyLabel,
  selected,
  playing = false,
  onSelect,
}: {
  intervals: DispatchInterval[];
  forecastIntervals: DispatchInterval[];
  prices: MarketPrice[];
  weather: WeatherDriver[];
  decisions: Decision[];
  timeZone: string;
  locale: Locale;
  forecast: boolean;
  whyHref: string;
  whyLabel: string;
  selected: string | null;
  playing?: boolean;
  onSelect: (ts: string | null) => void;
}) {
  const [filter, setFilter] = useState<DayFilter>("all");
  const rootRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<"Previous interval" | "Next interval" | null>(null);
  const priceByTs = useMemo(() => new Map(prices.map((price) => [price.ts, price])), [prices]);
  const forecastByTs = useMemo(() => new Map(forecastIntervals.map((interval) => [interval.ts, interval])), [forecastIntervals]);
  const forecastAvailable = forecastIntervals.length > 0;
  const matches = useMemo(
    () => matchingTimestamps(filter, intervals, forecastByTs),
    [filter, intervals, forecastByTs],
  );
  const matchSet = useMemo(() => new Set(matches), [matches]);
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
      match:
        filter === "all" ||
        (filter === "disagreement" && !forecastAvailable) ||
        intervalMatches(filter, interval, forecastByTs.get(interval.ts)),
    };
  });
  const decision = decisions.find((item) => selected && selected >= item.ts && selected <= item.endTs) ?? decisions.find((item) => item.ts === selected);
  const matchIndex = selected ? matches.indexOf(selected) : -1;
  const canPrev = matches.length > 0 && (selected == null || matchIndex !== 0);
  const canNext = matches.length > 0 && (selected == null || matchIndex !== matches.length - 1);

  function step(direction: -1 | 1) {
    restoreFocus.current = direction === 1 ? "Next interval" : "Previous interval";
    onSelect(stepTimestamp(matches, selected, direction));
  }

  useEffect(() => {
    const label = restoreFocus.current;
    if (!label) return;
    restoreFocus.current = null;
    rootRef.current?.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)?.focus();
  }, [selected]);

  function chooseFilter(next: DayFilter) {
    setFilter(next);
    if (!selected) return;
    const interval = intervals.find((item) => item.ts === selected);
    if (!interval) {
      onSelect(null);
      return;
    }
    if (next === "disagreement" && !forecastAvailable) return;
    if (!intervalMatches(next, interval, forecastByTs.get(selected))) onSelect(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select")) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  }

  const stepper = (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => step(-1)} disabled={!canPrev} aria-label="Previous interval">
        Previous
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => step(1)} disabled={!canNext} aria-label="Next interval">
        Next
      </Button>
      <p className="num text-[12px] text-muted-foreground">
        {selected && matchIndex >= 0 ? `${matchIndex + 1} of ${matches.length}` : matches.length ? `${matches.length} to step through` : "None to step through"}
      </p>
    </div>
  );

  return (
    <div ref={rootRef} className="grid gap-3" onKeyDown={onKeyDown}>
      {forecast && <p className="text-[12px] text-needs">Forecast — this day has not settled. The chart is the morning expectation, not a result.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="segmented w-fit" role="group" aria-label="Dispatch filter">
          {DAY_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => chooseFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-[12px] text-muted-foreground" aria-live="polite">
          {matchSummary(filter, matches.length, forecastAvailable || filter !== "disagreement")}
        </p>
      </div>
      <DispatchTimeline points={points} onSelect={onSelect} selected={selected} />
      {filter !== "all" && !(filter === "disagreement" && !forecastAvailable) && (
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="w-16 shrink-0">Match</span>
          <div className="flex min-w-0 flex-1 gap-px" role="img" aria-label={matchSummary(filter, matches.length, forecastAvailable || filter !== "disagreement")}>
            {points.map((point) => (
              <i
                key={point.ts}
                title={point.match ? `${point.label} matches` : `${point.label} outside this filter`}
                className="h-2 flex-1"
                style={{ background: point.match ? "var(--primary)" : "var(--muted)", opacity: point.match ? 1 : 0.55 }}
              />
            ))}
          </div>
        </div>
      )}
      {!selected && !playing && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] text-muted-foreground">Click anywhere on the chart to see what the battery did in that quarter-hour, and why. Previous and Next step through the current filter.</p>
          {stepper}
        </div>
      )}
      {playing && (
        <p className="text-[12px] text-muted-foreground">Playing the day. The battery follows state of charge. Click a quarter-hour to stop.</p>
      )}
      <Lane intervals={intervals} weather={weather} timeZone={timeZone} matchSet={filter === "all" ? null : matchSet} />
      {selected && !playing && !decision && (
        <aside className="appear rounded-[8px] border border-border bg-muted/50 px-4 py-3" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="label">{points.find((p) => p.ts === selected)?.label}</p>
            {stepper}
          </div>
          <p className="mt-1">{points.find((p) => p.ts === selected)?.story}</p>
          <p className="mt-1 text-[12px] text-muted-foreground">No trade decision was logged in this quarter-hour.</p>
        </aside>
      )}
      {decision && !playing && (
        <aside className="card appear p-5" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="label">Trade decision</p>
              <h3 className="item-title">{decision.action === "hold" ? "Held" : decision.action === "charge" ? "Charged" : "Discharged"}</h3>
            </div>
            {stepper}
          </div>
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
  matchSet,
}: {
  intervals: DispatchInterval[];
  weather: WeatherDriver[];
  timeZone: string;
  matchSet: Set<string> | null;
}) {
  const maxWind = Math.max(1, ...weather.map((item) => Math.max(item.windActMw, item.windFcMw)));
  const dim = (ts: string) => (matchSet && !matchSet.has(ts) ? 0.28 : 1);
  return (
    <div className="grid gap-2 text-[11px] text-muted-foreground">
      <LaneRow
        label="Reserved"
        summary={`${intervals.filter((interval) => interval.reservedKw.afrrPos + interval.reservedKw.afrrNeg + interval.reservedKw.fcr > 0).length} quarter-hours with a reserve`}
      >
        {intervals.map((interval) => {
          const kw = interval.reservedKw.afrrPos + interval.reservedKw.afrrNeg + interval.reservedKw.fcr;
          const title = kw ? `Reserved ${Math.round(kw / 1000)} MW` : "No reserve";
          return <i key={interval.ts} title={title} className="lane-cell h-3 flex-1" style={{ background: kw ? "var(--series-cap)" : "var(--muted)", opacity: (kw ? 0.3 + Math.min(kw / 20000, 0.7) : 1) * dim(interval.ts) }} />;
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
            className="lane-cell h-3 flex-1"
            style={{
              background: interval.outageReason ? "repeating-linear-gradient(135deg, var(--idle), var(--idle) 2px, transparent 2px, transparent 4px)" : "var(--series-da)",
              opacity: (interval.availableKw > 0 ? 0.45 : 0.9) * dim(interval.ts),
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
