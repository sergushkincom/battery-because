import { describe, expect, it } from "vitest";
import { windowImpact } from "../lib/maintenance";
import { generate } from "../lib/mock/generate";
import {
  formatStamp,
  formatWallClock,
  formatWallLabel,
  monthGrid,
  wallFromInstant,
  wallRangeError,
  wallValue,
  zonedToIso,
} from "../lib/time";

describe("maintenance clock", () => {
  it("keeps a stored window on the same 24-hour wall time in a US locale", () => {
    const local = "2026-11-23T17:30";
    const zone = "Europe/Berlin";
    const stored = zonedToIso(local, zone);
    expect(stored).toBe("2026-11-23T16:30:00.000Z");

    const us = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(stored));
    expect(us).toMatch(/PM/);

    const labels = ["en-US", "en-GB", "de-DE"].map((locale) => {
      const browser = new Intl.DateTimeFormat(locale, {
        timeZone: zone,
        hour: "numeric",
        minute: "2-digit",
        hour12: locale === "en-US",
      }).format(new Date(stored));
      const back = wallFromInstant(stored, zone);
      const label = formatWallLabel(back);
      expect(wallValue(back)).toBe(local);
      expect(zonedToIso(wallValue(back), zone)).toBe(stored);
      expect(label).toBe("23 Nov 2026, 17:30");
      expect(label).not.toMatch(/AM|PM|am|pm/);
      expect(browser).not.toBe(label);
      return label;
    });
    expect(new Set(labels).size).toBe(1);
    expect(formatStamp(stored, zone)).toContain("17:30");
    expect(formatStamp(stored, zone)).not.toMatch(/AM|PM/);
  });

  it("displays every hour from 00 to 23", () => {
    for (let hour = 0; hour < 24; hour++) {
      const local = `2026-11-23T${String(hour).padStart(2, "0")}:30`;
      const stored = zonedToIso(local, "Europe/Berlin");
      const back = wallFromInstant(stored, "Europe/Berlin");
      expect(back.hour).toBe(hour);
      expect(back.minute).toBe(30);
      const clock = formatWallClock(back);
      expect(clock).toBe(`${String(hour).padStart(2, "0")}:30`);
      expect(clock).not.toMatch(/AM|PM|am|pm/);
      expect(zonedToIso(wallValue(back), "Europe/Berlin")).toBe(stored);
    }
    const midnight = zonedToIso("2026-11-23T00:00", "Europe/Berlin");
    const usMidnight = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Berlin",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(midnight));
    expect(usMidnight).toMatch(/AM/);
    expect(formatWallClock(wallFromInstant(midnight, "Europe/Berlin"))).toBe("00:00");
  });

  it("round-trips the asset zone, including summer time", () => {
    const cases = [
      ["2026-11-23T09:00", "Europe/Berlin", "2026-11-23T08:00:00.000Z"],
      ["2026-11-23T13:00", "Europe/Berlin", "2026-11-23T12:00:00.000Z"],
      ["2026-11-19T18:00", "Europe/Berlin", "2026-11-19T17:00:00.000Z"],
      ["2026-07-15T17:30", "Europe/Berlin", "2026-07-15T15:30:00.000Z"],
      ["2026-11-23T17:30", "Europe/Lisbon", "2026-11-23T17:30:00.000Z"],
      ["2026-07-15T17:30", "Europe/Lisbon", "2026-07-15T16:30:00.000Z"],
    ] as const;
    for (const [local, zone, iso] of cases) {
      expect(zonedToIso(local, zone)).toBe(iso);
      expect(wallValue(wallFromInstant(iso, zone))).toBe(local);
    }
  });

  it("rejects an end that is not after the start", () => {
    expect(wallRangeError("2026-11-23T09:00", "2026-11-23T13:00")).toBeNull();
    expect(wallRangeError("2026-11-23T09:00", "2026-11-23T17:30")).toBeNull();
    expect(wallRangeError("2026-11-23T17:30", "2026-11-23T13:00")).toBe("End must be after the start.");
    expect(wallRangeError("2026-11-23T09:00", "2026-11-23T09:00")).toBe("End must be after the start.");
    expect(wallRangeError("2026-11-24T09:00", "2026-11-23T18:00")).toBe("End must be after the start.");
    expect(wallRangeError("nope", "2026-11-23T13:00")).toBe("Enter a date and a 24-hour time.");
  });

  it("starts the month grid on Monday", () => {
    const cells = monthGrid(2026, 11);
    expect(cells.slice(0, 7)).toEqual([null, null, null, null, null, null, 1]);
    expect(cells[28]).toBe(23);
    expect(cells.filter((day) => day != null)).toHaveLength(30);
  });

  it("prices the same instants the clock edits", () => {
    const ds = generate();
    const slots = ds.forecastIntervals
      .filter((row) => row.assetId === "lechfeld-1")
      .map((row) => ({ ts: row.ts, revenueCents: row.revenueCents }));
    const asset = ds.assets.find((item) => item.id === "lechfeld-1")!;
    const morning = windowImpact(
      slots,
      zonedToIso("2026-11-23T09:00", asset.timezone),
      zonedToIso("2026-11-23T13:00", asset.timezone),
      asset.powerKw,
      asset.powerKw,
    );
    const afternoon = windowImpact(
      slots,
      zonedToIso("2026-11-23T09:00", asset.timezone),
      zonedToIso("2026-11-23T17:30", asset.timezone),
      asset.powerKw,
      asset.powerKw,
    );
    expect(afternoon).not.toBe(morning);
  });
});
