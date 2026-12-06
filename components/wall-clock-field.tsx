"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  WEEKDAYS_MON,
  formatMonthYear,
  formatWallClock,
  formatWallDate,
  formatWallLabel,
  monthGrid,
  parseWall,
  shiftMonth,
  shiftWallDay,
  wallValue,
  type WallTime,
} from "@/lib/time";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const QUARTER_HOURS = [0, 15, 30, 45];

/**
 * 24-hour date and time in the asset's zone.
 * The value is wall time ("2026-11-23T17:30"), the same string `zonedToIso` already reads.
 * Nothing here uses `datetime-local`, so a US browser cannot show AM/PM.
 */
export function WallClockField({
  label,
  value,
  timeZone,
  onChange,
  invalid = false,
  describedBy,
  open,
  onOpenChange,
  overlay = false,
}: {
  label: string;
  value: string;
  timeZone: string;
  onChange: (next: string) => void;
  invalid?: boolean;
  describedBy?: string;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  /** Float over the following fields. Inline grows the row so the forecast stays visible. */
  overlay?: boolean;
}) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [ownOpen, setOwnOpen] = useState(false);
  const isOpen = open ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const time = parseWall(value);
  const [view, setView] = useState(() => ({ year: time?.year ?? 2026, month: time?.month ?? 11 }));
  const [seenOpen, setSeenOpen] = useState(isOpen);

  if (isOpen !== seenOpen) {
    setSeenOpen(isOpen);
    if (isOpen && time && (view.year !== time.year || view.month !== time.month)) {
      setView({ year: time.year, month: time.month });
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, setOpen]);

  useEffect(() => {
    if (!isOpen) return;
    panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [isOpen]);

  return (
    <div ref={rootRef} className={cn("relative min-w-0", !overlay && "self-start")}>
      <button
        type="button"
        className={cn("field flex w-full items-center gap-2 text-left", invalid && "wall-invalid")}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={isOpen ? panelId : undefined}
        aria-describedby={describedBy}
        aria-label={`${label}, ${time ? formatWallLabel(time) : value}, ${timeZone}`}
        data-wall={label.toLowerCase()}
        data-time={time ? formatWallClock(time) : ""}
        onClick={() => time && setOpen(!isOpen)}
      >
        <span className="num min-w-0 flex-1 truncate">{time ? formatWallDate(time) : value}</span>
        <span className="num">{time ? formatWallClock(time) : "--:--"}</span>
        <Clock size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      {isOpen && time && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={`${label}, ${timeZone}, 24-hour`}
          data-wall-panel={label.toLowerCase()}
          className={cn(
            "wall-panel z-10 w-full max-w-[336px] rounded-[8px] border border-border bg-surface p-3 shadow-[var(--shadow-pop)]",
            overlay ? "absolute left-0 top-[calc(100%+4px)]" : "relative mt-1.5",
          )}
        >
          <ClockPanel
            time={time}
            timeZone={timeZone}
            view={view}
            onView={setView}
            onCommit={(next) => {
              onChange(wallValue(next));
              if (next.year !== view.year || next.month !== view.month) setView({ year: next.year, month: next.month });
            }}
          />
        </div>
      )}
    </div>
  );
}

function ClockPanel({
  time,
  timeZone,
  view,
  onView,
  onCommit,
}: {
  time: WallTime;
  timeZone: string;
  view: { year: number; month: number };
  onView: (next: { year: number; month: number }) => void;
  onCommit: (next: WallTime) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cells = monthGrid(view.year, view.month);
  const weeks: (number | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));
  const inView = time.year === view.year && time.month === view.month;
  const minutes = QUARTER_HOURS.includes(time.minute) ? QUARTER_HOURS : [...QUARTER_HOURS, time.minute].sort((a, b) => a - b);

  function focus(selector: string) {
    requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLButtonElement>(selector)?.focus();
    });
  }

  function moveDay(day: number, step: number) {
    const next = shiftWallDay({ ...time, year: view.year, month: view.month, day }, step);
    onCommit(next);
    focus(`[data-wall-day="${next.year}-${next.month}-${next.day}"]`);
  }

  function moveHour(step: number) {
    const hour = (time.hour + step + 24) % 24;
    onCommit({ ...time, hour });
    focus(`[data-wall-hour="${hour}"]`);
  }

  function moveMinute(step: number) {
    const index = Math.max(0, minutes.indexOf(time.minute));
    const minute = minutes[(index + step + minutes.length) % minutes.length];
    onCommit({ ...time, minute });
    focus(`[data-wall-minute="${minute}"]`);
  }

  return (
    <div ref={rootRef}>
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded-[6px] text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Previous month"
          onClick={() => onView(shiftMonth(view.year, view.month, -1))}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <p className="text-[13px] font-medium">{formatMonthYear(view.year, view.month)}</p>
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded-[6px] text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Next month"
          onClick={() => onView(shiftMonth(view.year, view.month, 1))}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2 grid gap-1" role="grid" aria-label={formatMonthYear(view.year, view.month)}>
        <div role="row" className="grid grid-cols-7 gap-1">
          {WEEKDAYS_MON.map((name) => (
            <span key={name} role="columnheader" className="flex h-6 items-center justify-center text-[11px] font-medium text-muted-foreground">
              {name}
            </span>
          ))}
        </div>
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} role="row" className="grid grid-cols-7 gap-1">
            {week.map((day, dayIndex) =>
              day == null ? (
                <span key={`blank-${weekIndex}-${dayIndex}`} className="h-8" />
              ) : (
                <button
                  key={day}
                  type="button"
                  role="gridcell"
                  data-wall-day={`${view.year}-${view.month}-${day}`}
                  aria-selected={inView && time.day === day}
                  aria-label={`${day} ${formatMonthYear(view.year, view.month)}`}
                  tabIndex={!inView ? (day === 1 ? 0 : -1) : time.day === day ? 0 : -1}
                  className={cn(
                    "num flex h-8 items-center justify-center rounded-[6px] text-[13px] hover:bg-muted",
                    inView && time.day === day && "bg-primary font-medium text-primary-foreground hover:bg-primary-hover",
                  )}
                  onClick={() => onCommit({ ...time, year: view.year, month: view.month, day })}
                  onKeyDown={(event) => {
                    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7 }[event.key];
                    if (step == null) return;
                    event.preventDefault();
                    moveDay(day, step);
                  }}
                >
                  {day}
                </button>
              ),
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-border pt-3">
        <p className="label">Time</p>
        <p className="num text-[15px] font-medium" data-wall-readout>
          {formatWallClock(time)}
        </p>
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1" role="group" aria-label="Hour">
        {HOURS.map((hour) => {
          const selected = time.hour === hour;
          return (
            <button
              key={hour}
              type="button"
              data-wall-hour={hour}
              aria-pressed={selected}
              aria-label={`${String(hour).padStart(2, "0")}:00`}
              tabIndex={selected ? 0 : -1}
              className={cn(
                "num h-8 rounded-[6px] text-[13px] hover:bg-muted",
                selected && "bg-primary font-medium text-primary-foreground hover:bg-primary-hover",
              )}
              onClick={() => onCommit({ ...time, hour })}
              onKeyDown={(event) => {
                const step = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -6, ArrowDown: 6 }[event.key];
                if (step == null) return;
                event.preventDefault();
                moveHour(step);
              }}
            >
              {String(hour).padStart(2, "0")}
            </button>
          );
        })}
      </div>
      <div className={cn("mt-1 grid gap-1", minutes.length === 4 ? "grid-cols-4" : "grid-cols-5")} role="group" aria-label="Minute">
        {minutes.map((minute) => {
          const selected = time.minute === minute;
          const clock = formatWallClock({ ...time, minute });
          return (
            <button
              key={minute}
              type="button"
              data-wall-minute={minute}
              aria-pressed={selected}
              aria-label={clock}
              tabIndex={selected ? 0 : -1}
              className={cn(
                "num h-8 rounded-[6px] text-[13px] hover:bg-muted",
                selected && "bg-primary font-medium text-primary-foreground hover:bg-primary-hover",
              )}
              onClick={() => onCommit({ ...time, minute })}
              onKeyDown={(event) => {
                const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
                if (step == null) return;
                event.preventDefault();
                moveMinute(step);
              }}
            >
              {String(minute).padStart(2, "0")}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">{timeZone} · 24-hour</p>
    </div>
  );
}
