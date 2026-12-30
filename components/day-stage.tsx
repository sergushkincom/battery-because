"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DayExplorer } from "@/components/day-explorer";
import { SloshBattery } from "@/components/slosh-battery";
import { Button } from "@/components/ui/button";
import { chargeAt, nextPlayhead, storedMwh, type ChargeAction } from "@/lib/day-charge";
import { formatNumber, type Locale } from "@/lib/format";
import { formatClock } from "@/lib/time";
import type { Decision, DispatchInterval, MarketPrice, WeatherDriver } from "@/lib/types";

const PLAY_MS = 100;

const ACTION_LABEL: Record<ChargeAction, string> = {
  charge: "Charging",
  discharge: "Discharging",
  hold: "Holding",
  offline: "Offline",
  missing: "Missing",
  delayed: "Delayed",
};

export function DayStage({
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
  energyKwh,
  socMinPct,
  socMaxPct,
  trading,
  children,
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
  energyKwh: number;
  socMinPct: number;
  socMaxPct: number;
  trading: boolean;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const reading = useMemo(() => chargeAt(intervals, selected), [intervals, selected]);
  const shownTs = reading.interval?.ts ?? null;
  const powerKw = reading.interval && reading.interval.quality === "ok" ? reading.interval.powerKw : 0;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setSelected((current) => {
        const next = nextPlayhead(intervals, current);
        if (!next) {
          setPlaying(false);
          return current ?? intervals.at(-1)?.ts ?? null;
        }
        return next;
      });
    }, PLAY_MS);
    return () => window.clearInterval(id);
  }, [playing, intervals]);

  function pick(ts: string | null) {
    setPlaying(false);
    setSelected(ts);
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setSelected((current) => {
      if (!current || current === intervals.at(-1)?.ts) return intervals[0]?.ts ?? null;
      return current;
    });
    setPlaying(true);
  }

  const action = reading.action;
  const clock = shownTs ? formatClock(shownTs, timeZone) : "—";
  const stored = storedMwh(reading.socPct, energyKwh);
  const mw = Math.abs(powerKw) / 1000;
  const delayedDay = intervals.at(-1)?.quality === "delayed";

  return (
    <>
      {trading && intervals.length > 0 && (
        <article className="card charge-card p-5">
          <div className="charge-layout">
            <SloshBattery
              socPct={reading.socPct}
              powerKw={powerKw}
              socMinPct={socMinPct}
              socMaxPct={socMaxPct}
              label={`State of charge ${Math.round(reading.socPct)} percent`}
            />
            <div className="charge-readout">
              <p className="label">State of charge</p>
              <p className="num charge-soc">{formatNumber(Math.round(reading.socPct), locale, 0)}%</p>
              <p className="text-[13px] text-muted-foreground">
                <span className="num text-foreground">{formatNumber(stored, locale, 1)} MWh</span>
                {" "}of {formatNumber(energyKwh / 1000, locale, 0)} MWh
              </p>
              <p className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`charge-action charge-action-${action ?? "hold"}`}>{action ? ACTION_LABEL[action] : "Holding"}</span>
                <span className="num text-[13px]" data-clock>{clock}</span>
                {action === "charge" || action === "discharge" ? (
                  <span className="num text-[13px] text-muted-foreground">{formatNumber(mw, locale, 1)} MW</span>
                ) : null}
              </p>
              <p className="mt-2 max-w-md text-[13px] text-muted-foreground">
                {forecast
                  ? "Forecast charge for this day. Play the day and the liquid follows the morning book."
                  : reading.delayed || (!selected && delayedDay)
                    ? "Last telemetry 14:05. Later quarter-hours are delayed, so the liquid stays at the last known charge."
                    : selected
                      ? "The liquid is the state of charge in this quarter-hour."
                      : "End of day. Play the day and the liquid follows every quarter-hour."}
              </p>
              <div className="charge-trace mt-4" role="img" aria-label="State of charge through the day">
                {intervals.map((interval) => {
                  const on = interval.ts === selected;
                  const delayed = interval.quality === "delayed";
                  return (
                    <i
                      key={interval.ts}
                      title={`${formatClock(interval.ts, timeZone)} · ${delayed ? "delayed" : `${Math.round(interval.socPct)}%`}`}
                      className={on ? "is-playhead" : undefined}
                      style={{
                        height: `${Math.max(8, interval.socPct)}%`,
                        opacity: delayed ? 0.28 : on ? 1 : 0.55,
                      }}
                    />
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button type="button" variant="primary" onClick={togglePlay} aria-pressed={playing}>
                  {playing ? "Pause the day" : "Play the day"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPlaying(false);
                    setSelected(null);
                  }}
                  disabled={!selected && !playing}
                >
                  End of day
                </Button>
              </div>
            </div>
          </div>
        </article>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <article className="card p-5">
          <h2 className="section-title mb-3">Dispatch</h2>
          <DayExplorer
            intervals={intervals}
            forecastIntervals={forecastIntervals}
            prices={prices}
            weather={weather}
            decisions={decisions}
            timeZone={timeZone}
            locale={locale}
            forecast={forecast}
            whyHref={whyHref}
            whyLabel={whyLabel}
            selected={selected}
            playing={playing}
            onSelect={pick}
          />
        </article>
        {children}
      </div>
    </>
  );
}
