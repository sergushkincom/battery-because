export type SortDir = "asc" | "desc";
export type AriaSort = "ascending" | "descending" | "none";

export interface AssetTableFilters {
  query: string;
  country: string;
  state: string;
}

export function ariaSort(active: boolean, dir: SortDir): AriaSort {
  if (!active) return "none";
  return dir === "asc" ? "ascending" : "descending";
}

export function filtersActive(filters: AssetTableFilters): boolean {
  return filters.query.trim() !== "" || filters.country !== "all" || filters.state !== "all";
}

export function filterAssetRows<T extends { name: string; country: string; state: string }>(
  rows: T[],
  filters: AssetTableFilters,
): T[] {
  const query = filters.query.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.country !== "all" && row.country !== filters.country) return false;
    if (filters.state !== "all" && row.state !== filters.state) return false;
    if (!query) return true;
    return row.name.toLowerCase().includes(query);
  });
}

export function sortAssetRows<T>(rows: T[], key: keyof T, dir: SortDir): T[] {
  const next = [...rows];
  next.sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
    return dir === "asc" ? cmp : -cmp;
  });
  return next;
}

export function visibleAssetRows<T extends { name: string; country: string; state: string }>(
  rows: T[],
  filters: AssetTableFilters,
  key: keyof T,
  dir: SortDir,
): T[] {
  return sortAssetRows(filterAssetRows(rows, filters), key, dir);
}
