"use client";

import { useMemo, useState } from "react";
import { AiMark } from "@/components/ai-mark";
import { useDemo } from "@/components/demo-store";
import { DownloadCsv } from "@/components/download-csv";
import { StateChip, toneForAudit } from "@/components/state-chip";
import { formatEUR, type Locale } from "@/lib/format";
import { ACTOR_LABEL, AUDIT_STATE_LABEL } from "@/lib/labels";
import { bidEffectFact, whyFor } from "@/lib/provenance";
import type { ViewQuery } from "@/lib/query";
import { formatStamp } from "@/lib/time";
import type { AuditEntry } from "@/lib/types";

export function LogMerge({
  seed,
  assets,
  locale,
  title,
  intro,
  assetId,
  nav,
  query,
}: {
  seed: AuditEntry[];
  assets: { id: string; name: string; timezone: string }[];
  locale: Locale;
  title: string;
  intro: string;
  assetId?: string;
  query: ViewQuery;
  nav?: React.ReactNode;
}) {
  const demo = useDemo();
  const [actor, setActor] = useState("all");
  const [type, setType] = useState("all");
  const [limit, setLimit] = useState(40);
  const names = new Map(assets.map((asset) => [asset.id, asset]));
  const rows = useMemo(() => {
    const merged = [...demo.overlay.audit, ...seed].filter((row) => (assetId ? row.assetId === assetId : true));
    return merged
      .filter((row) => (actor === "all" || row.actor.type === actor) && (type === "all" || row.type === type))
      .sort((a, b) => (a.ts < b.ts ? 1 : -1));
  }, [demo.overlay.audit, seed, assetId, actor, type]);
  const visible = rows.slice(0, limit);

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="text-muted-foreground">{intro}</p>
        </div>
        <DownloadCsv
          label="Export CSV"
          filename="because-audit.csv"
          rows={rows.map((row) => ({
            time: row.ts,
            asset: names.get(row.assetId)?.name ?? row.assetId,
            actor: row.actor.name,
            type: row.type,
            summary: row.summary,
            reason: row.reason,
            state: row.state,
            effect_eur: row.effectCents != null ? (row.effectCents / 100).toFixed(2) : "",
          }))}
        />
      </header>
      {nav}
      <div className="flex flex-wrap gap-2">
        <label className="text-[12px]">
          Actor
          <select className="field ml-1.5" value={actor} onChange={(e) => setActor(e.target.value)}>
            <option value="all">All</option>
            <option value="system">System</option>
            <option value="operator">Operator</option>
            <option value="owner">Owner</option>
          </select>
        </label>
        <label className="text-[12px]">
          Type
          <select className="field ml-1.5" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All</option>
            {["bid", "dispatch", "override", "approval", "alert", "report", "rule_change"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      {visible.length === 0 && <p className="card p-5 text-muted-foreground">No entries match these filters.</p>}
      <ol className="grid gap-2">
        {visible.map((row) => {
          const asset = names.get(row.assetId);
          const zone = asset?.timezone ?? "Europe/Berlin";
          const when = formatStamp(row.ts, zone);
          const why = row.type === "bid" ? whyFor(query, row.assetId, row.ts.slice(0, 10), row.ts.slice(0, 10)) : null;
          return (
            <li key={row.id} className="card px-4 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{row.summary}</p>
                <StateChip tone={toneForAudit(row.state)}>{AUDIT_STATE_LABEL[row.state]}</StateChip>
              </div>
              <p className="mt-1">{row.reason}</p>
              <p className="mt-1 flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
                <span className="num">
                  {when} · {asset?.name ?? "Portfolio"} · {ACTOR_LABEL[row.actor.type]} {row.actor.name}
                </span>
                {row.effectCents != null && why ? (
                  <span className="inline-flex items-center gap-1">
                    <span className="num">· {formatEUR(row.effectCents, locale, 0)}</span>
                    <AiMark
                      fact={bidEffectFact({
                        locale,
                        effectCents: row.effectCents,
                        when,
                        whyHref: why.href,
                        whyLabel: why.label,
                      })}
                    />
                  </span>
                ) : row.effectCents != null ? (
                  <span className="num">· {formatEUR(row.effectCents, locale, 0)}</span>
                ) : null}
              </p>
            </li>
          );
        })}
      </ol>
      {limit < rows.length && (
        <button type="button" className="justify-self-start link" onClick={() => setLimit((value) => value + 40)}>
          Show more
        </button>
      )}
    </div>
  );
}
