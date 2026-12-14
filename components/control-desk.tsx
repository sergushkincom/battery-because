"use client";

import { useMemo, useState } from "react";
import { AiMark } from "@/components/ai-mark";
import { ApprovalActions, ApprovalChip } from "@/components/approval-actions";
import { useDemo } from "@/components/demo-store";
import { IconReplay } from "@/components/icon-replay";
import { MotionIcon } from "@/components/motion-icons";
import { StateChip } from "@/components/state-chip";
import { Button } from "@/components/ui/button";
import { formatEUR, type Locale } from "@/lib/format";
import { MODE_LABEL } from "@/lib/labels";
import { suggestCheaperWindow, windowImpact, type RevenueSlot } from "@/lib/maintenance";
import { bidFact, maintenanceFact, shiftFact } from "@/lib/provenance";
import { DEMO_NOW, formatStamp, wallRangeError, zonedToIso } from "@/lib/time";
import { WallClockField } from "@/components/wall-clock-field";
import type { ApprovalRequest, Asset, AutonomyRule, Role } from "@/lib/types";

const ACTOR: Record<Role, string> = {
  owner: "Jonas Adler",
  stadtwerk: "Lina Krüger",
  operator: "Mara Keller",
};

export function ControlDesk({
  asset,
  rules,
  approvals,
  slots,
  role,
  locale,
  timeZone,
  whyHref,
  whyLabel,
}: {
  asset: Asset;
  rules: AutonomyRule[];
  approvals: ApprovalRequest[];
  slots: RevenueSlot[];
  role: Role;
  locale: Locale;
  timeZone: string;
  whyHref: string;
  whyLabel: string;
}) {
  const demo = useDemo();
  const canEdit = role === "owner";
  const [start, setStart] = useState("2026-11-23T09:00");
  const [end, setEnd] = useState("2026-11-23T13:00");
  const [openClock, setOpenClock] = useState<"start" | "end" | null>(null);
  const [mw, setMw] = useState(asset.powerKw / 1000);
  const [reason, setReason] = useState("Inverter service");
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const [pauseUntil, setPauseUntil] = useState("2026-11-19T18:00");
  const [pauseReason, setPauseReason] = useState("Check the fans before the evening peak");
  const [capMw, setCapMw] = useState(Math.round(asset.powerKw / 2000));
  const [reserve, setReserve] = useState(20);

  const rangeError = wallRangeError(start, end);
  const impact = useMemo(() => {
    const startIso = zonedToIso(start, timeZone);
    const endIso = zonedToIso(end, timeZone);
    const cents = windowImpact(slots, startIso, endIso, mw * 1000, asset.powerKw);
    const suggestion = suggestCheaperWindow(slots, startIso, endIso, mw * 1000, asset.powerKw);
    return { cents, suggestion, startIso, endIso };
  }, [slots, start, end, mw, asset.powerKw, timeZone]);

  return (
    <div className="grid gap-4">
      <article className="table-wrap">
        <table className="table-grid">
          <caption className="px-4 py-3 text-left section-title">Autonomy</caption>
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Who acts</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => {
              const mode = demo.overlay.rules[`${asset.id}::${rule.action}`] ?? rule.mode;
              return (
                <tr key={rule.action}>
                  <th scope="row" className="bg-transparent font-normal">
                    {rule.action}
                  </th>
                  <td>
                    {canEdit ? (
                      <span className="motion-host inline-flex items-center gap-2">
                        <IconReplay status={mode} hidden={mode !== "approval"} className="text-needs">
                          <MotionIcon name="needs-approval" size={14} />
                        </IconReplay>
                        <select
                          aria-label={rule.action}
                          className="field"
                          value={mode}
                          onChange={(event) =>
                            demo.setRule(asset.id, rule.action, event.target.value as AutonomyRule["mode"], ACTOR[role], role)
                          }
                        >
                          <option value="auto">Acts alone</option>
                          <option value="approval">Needs approval</option>
                          <option value="never">Never alone</option>
                        </select>
                      </span>
                    ) : (
                      <StateChip
                        tone={mode === "approval" ? "needs" : mode === "never" ? "rejected" : "system"}
                        mark={mode === "approval" ? "needs-approval" : undefined}
                      >
                        {MODE_LABEL[mode]}
                      </StateChip>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!canEdit && <p className="px-4 py-2 text-[12px] text-muted-foreground">Only the asset owner can change who acts alone.</p>}
      </article>

      <section className="grid gap-3">
        <h2 className="section-title">Pending approvals</h2>
        {approvals.length === 0 && <p className="text-muted-foreground">Nothing is waiting.</p>}
        {approvals.map((item) => (
          <article key={item.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="item-title">{item.action}</h3>
              <ApprovalChip item={item} expiredTone="idle" />
            </div>
            <p className="mt-1">{item.reason}</p>
            <p className="mt-1 flex flex-wrap items-center gap-1 text-[12px]">
              Expected{" "}
              <span className="inline-flex items-center gap-1">
                <span className="num">
                  {formatEUR(item.expectedCents[0], locale, 0)} to {formatEUR(item.expectedCents[1], locale, 0)}
                </span>
                <AiMark fact={bidFact({ locale, item, timeZone, whyHref, whyLabel })} />
              </span>
              <span className="num">· gate {formatStamp(item.deadline, timeZone)}</span>
            </p>
            <ApprovalActions item={item} role={role} />
          </article>
        ))}
      </section>

      <section className="card motion-scope p-5">
        <h2 className="section-title motion-host flex items-center gap-2">
          <IconReplay status={confirmed ? "confirmed" : "open"}>
            <MotionIcon name="maintenance" size={16} />
          </IconReplay>
          Plan maintenance
        </h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          The impact is the forecast revenue those slots would have earned. Nothing is emailed. Times are {timeZone}, on a 24-hour clock.
        </p>
        <div className="mt-3 grid items-start gap-2 md:grid-cols-2">
          <div className="grid gap-1.5">
            <span>Start</span>
            <WallClockField
              label="Start"
              value={start}
              timeZone={timeZone}
              open={openClock === "start"}
              onOpenChange={(next) => setOpenClock(next ? "start" : null)}
              onChange={(next) => {
                setStart(next);
                setConfirmed(null);
              }}
            />
          </div>
          <div className="grid gap-1.5">
            <span>End</span>
            <WallClockField
              label="End"
              value={end}
              timeZone={timeZone}
              invalid={rangeError != null}
              describedBy={rangeError ? "maintenance-range" : undefined}
              open={openClock === "end"}
              onOpenChange={(next) => setOpenClock(next ? "end" : null)}
              onChange={(next) => {
                setEnd(next);
                setConfirmed(null);
              }}
            />
          </div>
          <label>
            MW affected
            <input type="number" min={1} max={asset.powerKw / 1000} value={mw} onChange={(e) => setMw(Number(e.target.value))} className="num field mt-1.5 block w-full" />
          </label>
          <label>
            Reason
            <input value={reason} onChange={(e) => setReason(e.target.value)} className="field mt-1.5 block w-full" />
          </label>
        </div>
        {rangeError ? (
          <p id="maintenance-range" className="mt-3 text-accent" role="alert">
            {rangeError}
          </p>
        ) : (
          <p className="mt-3" data-forecast={impact.cents}>
            Forecast net in this window:{" "}
            <span className="inline-flex items-center gap-1">
              <span className="num font-medium">{formatEUR(impact.cents, locale, 0)}</span>
              <AiMark
                fact={maintenanceFact({
                  locale,
                  cents: impact.cents,
                  slots: slots.filter((slot) => slot.ts >= impact.startIso && slot.ts < impact.endIso).length,
                  lostMw: mw,
                  powerMw: asset.powerKw / 1000,
                  forward: impact.startIso > DEMO_NOW,
                  whyHref,
                  whyLabel,
                })}
              />
            </span>
            .
            {impact.cents < 0 ? " Taking it offline avoids a charge, so the window is cheap." : " This is revenue the book would give up."}
          </p>
        )}
        {!rangeError && impact.suggestion && (
          <p className="mt-1 flex flex-wrap items-center gap-1 text-[13px]">
            Moving to {formatStamp(impact.suggestion.start, timeZone)}–{formatStamp(impact.suggestion.end, timeZone)} saves about{" "}
            <span className="inline-flex items-center gap-1">
              <span className="num">{formatEUR(impact.suggestion.saveCents, locale, 0)}</span>
              <AiMark
                fact={shiftFact({
                  locale,
                  saveCents: impact.suggestion.saveCents,
                  currentCents: impact.cents,
                  otherCents: impact.suggestion.cents,
                  forward: impact.suggestion.start > DEMO_NOW,
                  whyHref,
                  whyLabel,
                })}
              />
            </span>
            .
          </p>
        )}
        <Button
          className="maint-go mt-3"
          variant="primary"
          type="button"
          disabled={rangeError != null}
          onClick={() => {
            if (rangeError) return;
            demo.planMaintenance(
              {
                assetId: asset.id,
                start: impact.startIso,
                end: impact.endIso,
                lostKw: mw * 1000,
                reason: "planned_maintenance",
                knownAhead: true,
              },
              impact.cents,
              ACTOR[role],
              role,
            );
            setConfirmed(`Confirmed. ${reason}. Trading during this window stays Never alone.`);
          }}
        >
          Confirm window
        </Button>
        {confirmed && (
          <p className="mt-2" role="status">
            <StateChip tone="approved">Confirmed</StateChip> {confirmed}
          </p>
        )}
        {demo.overlay.outages.filter((item) => item.assetId === asset.id).map((item) => (
          <p key={item.start} className="mt-2 text-[12px] text-muted-foreground">
            Confirmed {formatStamp(item.start, timeZone)} to {formatStamp(item.end, timeZone)}, {item.lostKw / 1000} MW.
          </p>
        ))}
      </section>

      <section className="card p-5">
        <h2 className="section-title">Override</h2>
        <p className="text-[12px] text-muted-foreground">Every override is time-boxed and written to the audit log.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <form
            className="flex flex-col gap-2 rounded-[8px] border border-border bg-background/60 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              demo.addOverride(
                { assetId: asset.id, summary: `Paused trading until ${pauseUntil}`, reason: pauseReason, effectCents: -Math.abs(impact.cents) },
                ACTOR[role],
                role,
                { pauses: [{ id: `pause-${Date.now()}`, assetId: asset.id, until: zonedToIso(pauseUntil, timeZone), reason: pauseReason }] },
              );
            }}
          >
            <h3 className="font-medium">Pause trading</h3>
            <div className="grid gap-1">
              <span className="label">Until</span>
              <WallClockField label="Until" value={pauseUntil} timeZone={timeZone} onChange={setPauseUntil} overlay />
            </div>
            <label className="label grid gap-1">
              Reason
              <input value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} className="field font-normal text-foreground" />
            </label>
            <Button type="submit" className="mt-auto">Pause until then</Button>
          </form>
          <form
            className="flex flex-col gap-2 rounded-[8px] border border-border bg-background/60 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              demo.addOverride(
                { assetId: asset.id, summary: `Capped power at ${capMw} MW`, reason: "Time-boxed power cap.", effectCents: undefined },
                ACTOR[role],
                role,
                { caps: [{ id: `cap-${Date.now()}`, assetId: asset.id, until: zonedToIso(pauseUntil, timeZone), maxKw: capMw * 1000, reason: "Time-boxed power cap." }] },
              );
            }}
          >
            <h3 className="font-medium">Cap power</h3>
            <label className="label grid gap-1">
              Maximum, MW
              <input type="number" min={1} value={capMw} onChange={(e) => setCapMw(Number(e.target.value))} className="field num font-normal text-foreground" />
            </label>
            <p className="text-[12px] text-muted-foreground">Until the pause time on the left.</p>
            <Button type="submit" className="mt-auto">Set cap</Button>
          </form>
          <form
            className="flex flex-col gap-2 rounded-[8px] border border-border bg-background/60 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              demo.addOverride(
                { assetId: asset.id, summary: `SoC reserve ${reserve}%`, reason: "Keep a reserve until the time box ends.", effectCents: undefined },
                ACTOR[role],
                role,
                { reserves: [{ id: `soc-${Date.now()}`, assetId: asset.id, until: zonedToIso(pauseUntil, timeZone), socPct: reserve, reason: "Keep a reserve until the time box ends." }] },
              );
            }}
          >
            <h3 className="font-medium">SoC reserve</h3>
            <label className="label grid gap-1">
              Keep at least, %
              <input type="number" min={5} max={80} value={reserve} onChange={(e) => setReserve(Number(e.target.value))} className="field num font-normal text-foreground" />
            </label>
            <p className="text-[12px] text-muted-foreground">Until the pause time on the left.</p>
            <Button type="submit" className="mt-auto">Keep reserve</Button>
          </form>
        </div>
        <ul className="mt-3 text-[12px] text-muted-foreground">
          {demo.overlay.pauses.filter((item) => item.assetId === asset.id).map((item) => (
            <li key={item.id}>Paused until {formatStamp(item.until, timeZone)}. {item.reason}</li>
          ))}
          {demo.overlay.caps.filter((item) => item.assetId === asset.id).map((item) => (
            <li key={item.id}>Power cap {item.maxKw / 1000} MW until {formatStamp(item.until, timeZone)}.</li>
          ))}
        </ul>
      </section>

      <section className="card p-5">
        <h2 className="section-title">Limits</h2>
        <dl className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Limit label="Grid connection" value={`${asset.gridLimitKw / 1000} MW`} />
          <Limit label="SoC" value={`${asset.socMinPct}–${asset.socMaxPct}%`} />
          <Limit label="Cycles / day" value={String(asset.maxCyclesPerDay)} />
          <Limit label="State of health" value={`${asset.stateOfHealthPct}%`} />
        </dl>
      </section>
    </div>
  );
}

function Limit({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="num mt-1 text-[15px] font-medium">{value}</dd>
    </div>
  );
}
