import type { Country } from "./types";

export const DEMO_TODAY = "2026-11-19";
export const DEMO_NOW = "2026-11-19T13:05:00.000Z";
export const WINDOW_DAYS = 90;
export const SEED = 20261119;

export const COUNTRIES: Country[] = ["DE", "PL", "IT", "ES", "PT"];

export const TIMEZONE: Record<Country, string> = {
  DE: "Europe/Berlin",
  PL: "Europe/Warsaw",
  IT: "Europe/Rome",
  ES: "Europe/Madrid",
  PT: "Europe/Lisbon",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export const WINDOW_START = addDays(DEMO_TODAY, -(WINDOW_DAYS - 1));
export const FORECAST_END = addDays(DEMO_TODAY, 7);
export const MAINTENANCE_START = addDays(DEMO_TODAY, -3);

export function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function weekdayIndex(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function formatDayShort(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** EU DST ends 2026-10-25. Portugal is one hour behind Central Europe. */
export function offsetHours(country: Country, date: string): number {
  const summer = date < "2026-10-25";
  if (country === "PT") return summer ? 1 : 0;
  return summer ? 2 : 1;
}

export function slotIso(date: string, quarter: number, offsetH: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d, 0, quarter * 15, 0) - offsetH * 3_600_000;
  return new Date(utc).toISOString();
}

export function formatClock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(new Date(iso));
}

export function formatStamp(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(new Date(iso));
}

export const DELAY_FROM = "2026-11-19T13:15:00.000Z";

/** Offset of a time zone at a given instant, in milliseconds (local wall time minus UTC). */
function zoneOffsetMs(ts: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ts));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - ts;
}

/**
 * Reads a wall-time value ("2026-11-23T09:00") in the asset's zone.
 * `new Date(value)` would use the browser's zone, which differs between server and client.
 */
export function zonedToIso(local: string, timeZone: string): string {
  const [date, time = "00:00"] = local.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  const first = guess - zoneOffsetMs(guess, timeZone);
  return new Date(guess - zoneOffsetMs(first, timeZone)).toISOString();
}

export interface WallTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WEEKDAYS_MON = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** "2026-11-23T17:30" — the value the maintenance clock edits. Digits only, no day period. */
export function parseWall(value: string): WallTime | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (month < 1 || month > 12 || hour > 23 || minute > 59) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return { year, month, day, hour, minute };
}

export function wallValue(time: WallTime): string {
  return `${time.year}-${pad2(time.month)}-${pad2(time.day)}T${pad2(time.hour)}:${pad2(time.minute)}`;
}

/**
 * Wall clock of a stored instant in `timeZone`.
 * The hour is 0–23 from the zone offset, so a US locale cannot turn 17:30 into 5:30 PM.
 */
export function wallFromInstant(iso: string, timeZone: string): WallTime {
  const ts = Date.parse(iso);
  const local = new Date(ts + zoneOffsetMs(ts, timeZone));
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
  };
}

/** "23 Nov 2026". */
export function formatWallDate(time: WallTime): string {
  return `${time.day} ${MONTHS[time.month - 1]} ${time.year}`;
}

/** "23 Nov 2026, 17:30". Built from numbers, never from the browser's hour cycle. */
export function formatWallLabel(time: WallTime): string {
  return `${formatWallDate(time)}, ${pad2(time.hour)}:${pad2(time.minute)}`;
}

/** "17:30". */
export function formatWallClock(time: WallTime): string {
  return `${pad2(time.hour)}:${pad2(time.minute)}`;
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTH_LONG[month - 1]} ${year}`;
}

export function shiftWallDay(time: WallTime, days: number): WallTime {
  const next = new Date(Date.UTC(time.year, time.month - 1, time.day + days));
  return {
    ...time,
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
  };
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const next = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 };
}

/** Monday-first month. Leading and trailing blanks are null. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const lead = (first + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day++) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** Null when the window can be booked. End must be strictly after start, in wall time. */
export function wallRangeError(start: string, end: string): string | null {
  const from = parseWall(start);
  const to = parseWall(end);
  if (!from || !to) return "Enter a date and a 24-hour time.";
  if (wallValue(to) <= wallValue(from)) return "End must be after the start.";
  return null;
}
