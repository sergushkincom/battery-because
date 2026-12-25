"use client";

import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useState } from "react";
import { markForAttention, markForPlan, MotionIcon } from "@/components/motion-icons";
import { StateChip, toneForPlan, toneForPosition } from "@/components/state-chip";
import { Button } from "@/components/ui/button";
import { ariaSort, filtersActive, visibleAssetRows, type AriaSort, type SortDir } from "@/lib/asset-table";
import { formatEUR, formatNumber, formatPlanVariance, type Locale } from "@/lib/format";
import { PLAN_LABEL, POSITION_LABEL } from "@/lib/labels";
import type { MarketPosition, PlanState } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface AssetRow {
  id: string;
  name: string;
  country: string;
  mw: number;
  mwh: number;
  revenueCents: number;
  planCents: number;
  state: PlanState;
  position: MarketPosition;
  availability: number;
  attention: string;
  href: string;
}

export function AssetTable({ rows, locale }: { rows: AssetRow[]; locale: Locale }) {
  const [key, setKey] = useState<keyof AssetRow>("revenueCents");
  const [dir, setDir] = useState<SortDir>("desc");
  const [country, setCountry] = useState("all");
  const [state, setState] = useState("all");
  const [query, setQuery] = useState("");

  const filters = { query, country, state };
  const active = filtersActive(filters);

  const visible = useMemo(() => visibleAssetRows(rows, { query, country, state }, key, dir), [rows, key, dir, country, state, query]);

  function sort(next: keyof AssetRow) {
    if (key === next) setDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setKey(next);
      setDir("desc");
    }
  }

  function resetFilters() {
    setQuery("");
    setCountry("all");
    setState("all");
  }

  const countries = [...new Set(rows.map((row) => row.country))];
  const power = visible.reduce((s, row) => s + row.mw, 0);
  const revenue = visible.reduce((s, row) => s + row.revenueCents, 0);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-end gap-2">
        <label className="text-[12px] text-muted-foreground">
          Search assets
          <input
            className="field field-sm ml-1.5 w-[160px]"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Asset name"
            autoComplete="off"
          />
        </label>
        <label className="text-[12px] text-muted-foreground">
          Country
          <select className="field field-sm ml-1.5" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="all">All</option>
            {countries.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="text-[12px] text-muted-foreground">
          State
          <select className="field field-sm ml-1.5" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="all">All</option>
            {Object.entries(PLAN_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {active && (
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
            Reset filters
          </Button>
        )}
      </div>
      <div className="table-wrap">
        <table className="table-grid">
          <thead>
            <tr>
              <Th sort={ariaSort(key === "name", dir)} onClick={() => sort("name")}>
                Asset
              </Th>
              <Th sort={ariaSort(key === "country", dir)} onClick={() => sort("country")}>
                Country
              </Th>
              <Th sort={ariaSort(key === "mw", dir)} onClick={() => sort("mw")}>
                MW / MWh
              </Th>
              <Th sort={ariaSort(key === "revenueCents", dir)} onClick={() => sort("revenueCents")}>
                Revenue
              </Th>
              <Th sort={ariaSort(key === "state", dir)} onClick={() => sort("state")}>
                Vs plan
              </Th>
              <Th sort={ariaSort(key === "position", dir)} onClick={() => sort("position")}>
                Market
              </Th>
              <Th sort={ariaSort(key === "availability", dir)} onClick={() => sort("availability")}>
                Availability
              </Th>
              <th scope="col">Attention</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground">No assets match these filters.</span>
                    <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                      Reset filters
                    </Button>
                  </div>
                </td>
              </tr>
            )}
            {visible.map((row) => {
              const delta = row.revenueCents - row.planCents;
              return (
                <tr key={row.id}>
                  <td>
                    <Link href={row.href} className="relative font-medium text-primary after:absolute after:-inset-x-2 after:-inset-y-2 after:content-['']">
                      {row.name}
                    </Link>
                  </td>
                  <td>{row.country}</td>
                  <td className="num">
                    {formatNumber(row.mw, locale, 0)} / {formatNumber(row.mwh, locale, 0)}
                  </td>
                  <td className="num">
                    {row.state === "not_live" ? (
                      "—"
                    ) : (
                      <span className="flex flex-col justify-center leading-none">
                        <span>{formatEUR(row.revenueCents, locale, 0)}</span>
                        <span
                          className={cn(
                            "mt-0.5 text-[12px] tabular-nums",
                            delta > 0 ? "text-up" : delta < 0 ? "text-down" : "text-muted-foreground",
                          )}
                        >
                          <span className="sr-only">vs plan </span>
                          {formatPlanVariance(delta)}
                        </span>
                      </span>
                    )}
                  </td>
                  <td>
                    <StateChip tone={toneForPlan(row.state)} mark={markForPlan(row.state)}>
                      {PLAN_LABEL[row.state]}
                    </StateChip>
                  </td>
                  <td>
                    {row.state === "not_live" ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <StateChip tone={toneForPosition(row.position)}>{POSITION_LABEL[row.position]}</StateChip>
                    )}
                  </td>
                  <td className="num">{row.state === "not_live" ? "—" : `${Math.round(row.availability)}%`}</td>
                  <td className="max-w-[220px] text-[12px] text-muted-foreground">
                    {markForAttention(row.attention) ? (
                      <span className="motion-host inline-flex min-w-0 items-center gap-1.5">
                        <MotionIcon name="needs-attention" size={14} className="text-needs" />
                        <span className="min-w-0">{row.attention}</span>
                      </span>
                    ) : (
                      row.attention
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Total</td>
              <td className="num">{formatNumber(power, locale, 0)} MW</td>
              <td className="num">{formatEUR(revenue, locale, 0)}</td>
              <td colSpan={4} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function Th({ children, onClick, sort }: { children: React.ReactNode; onClick: () => void; sort: AriaSort }) {
  return (
    <th scope="col" aria-sort={sort}>
      <button type="button" className="relative inline-flex items-center gap-1 font-semibold after:absolute after:-inset-x-1 after:-inset-y-2 after:content-['']" onClick={onClick}>
        {children}
        {sort === "ascending" ? <ChevronUp size={12} aria-hidden="true" /> : null}
        {sort === "descending" ? <ChevronDown size={12} aria-hidden="true" /> : null}
      </button>
    </th>
  );
}
