import { describe, expect, it } from "vitest";
import { ariaSort, filterAssetRows, filtersActive, sortAssetRows, visibleAssetRows } from "../lib/asset-table";
import { formatPlanVariance } from "../lib/format";

const rows = [
  { name: "Lechfeld 1", country: "DE", state: "below_availability", revenueCents: 4_159_617, mw: 20 },
  { name: "Oderbruch", country: "DE", state: "below_market", revenueCents: 2_028_419, mw: 12 },
  { name: "Puglia Nord", country: "IT", state: "below_market", revenueCents: 4_193_467, mw: 18 },
  { name: "Tajo Sur", country: "ES", state: "not_live", revenueCents: 0, mw: 15 },
];

describe("formatPlanVariance", () => {
  it("writes a compact signed thousands figure", () => {
    expect(formatPlanVariance(1_400_000)).toBe("+€14k");
    expect(formatPlanVariance(-800_000)).toBe("−€8k");
    expect(formatPlanVariance(-8_017_681)).toBe("−€80k");
    expect(formatPlanVariance(2_056_255)).toBe("+€21k");
  });

  it("keeps amounts under a thousand euros in whole euros", () => {
    expect(formatPlanVariance(0)).toBe("€0");
    expect(formatPlanVariance(14_000)).toBe("+€140");
    expect(formatPlanVariance(-8_000)).toBe("−€80");
  });
});

describe("asset table filters and sort", () => {
  it("marks the active column and leaves the rest unsorted", () => {
    expect(ariaSort(true, "desc")).toBe("descending");
    expect(ariaSort(true, "asc")).toBe("ascending");
    expect(ariaSort(false, "desc")).toBe("none");
  });

  it("searches by asset name and combines with country and state", () => {
    expect(filterAssetRows(rows, { query: "lech", country: "all", state: "all" }).map((row) => row.name)).toEqual(["Lechfeld 1"]);
    expect(filterAssetRows(rows, { query: "", country: "DE", state: "below_market" }).map((row) => row.name)).toEqual(["Oderbruch"]);
    expect(filterAssetRows(rows, { query: "zzz", country: "all", state: "all" })).toEqual([]);
  });

  it("treats search, country, and state as resettable filters", () => {
    expect(filtersActive({ query: "", country: "all", state: "all" })).toBe(false);
    expect(filtersActive({ query: "  ", country: "all", state: "all" })).toBe(false);
    expect(filtersActive({ query: "Oder", country: "all", state: "all" })).toBe(true);
    expect(filtersActive({ query: "", country: "IT", state: "all" })).toBe(true);
    expect(filtersActive({ query: "", country: "all", state: "not_live" })).toBe(true);
  });

  it("sorts the visible rows by the active column", () => {
    expect(sortAssetRows(rows, "revenueCents", "desc").map((row) => row.name)).toEqual([
      "Puglia Nord",
      "Lechfeld 1",
      "Oderbruch",
      "Tajo Sur",
    ]);
    expect(visibleAssetRows(rows, { query: "", country: "DE", state: "all" }, "name", "asc").map((row) => row.name)).toEqual([
      "Lechfeld 1",
      "Oderbruch",
    ]);
  });
});
