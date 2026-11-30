"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDemo } from "@/components/demo-store";
import { StateChip } from "@/components/state-chip";
import { Button } from "@/components/ui/button";
import type { ApprovalRequest, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACTOR: Record<Role, string> = {
  owner: "Jonas Adler",
  stadtwerk: "Lina Krüger",
  operator: "Mara Keller",
};

type ChipTone = "needs" | "approved" | "rejected" | "idle";

const CHIP_INK: Record<ChipTone, string> = {
  needs: "var(--needs-human)",
  approved: "var(--approved)",
  rejected: "var(--rejected)",
  idle: "var(--idle)",
};

/** Background only, so a wash can cover the chip without a second dot. */
const CHIP_WASH: Record<ChipTone, string> = {
  needs: "bg-accent-soft",
  approved: "bg-muted",
  rejected: "bg-[color:var(--rejected)]/10",
  idle: "bg-muted",
};

function approvalChipCopy(state: ApprovalRequest["state"], expiredTone: "needs" | "idle"): { tone: ChipTone; label: string } {
  if (state === "approved") return { tone: "approved", label: "Approved" };
  if (state === "rejected") return { tone: "rejected", label: "Rejected" };
  if (state === "expired") return { tone: expiredTone, label: "Expired — system used safe default" };
  return { tone: "needs", label: "Needs a decision" };
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ApprovalChip({ item, expiredTone = "needs" }: { item: ApprovalRequest; expiredTone?: "needs" | "idle" }) {
  const demo = useDemo();
  const overlay = demo.overlay.approvals[item.id];
  const next = approvalChipCopy(overlay?.state ?? item.state, expiredTone);
  const [held, setHeld] = useState(next);
  const changed = held.tone !== next.tone || held.label !== next.label;
  const acted = demo.acted[item.id];
  const reduce = prefersReducedMotion();
  if (changed && (!acted || reduce)) setHeld(next);
  const wave = Boolean(acted) && changed && !reduce && demo.armed;

  return (
    <StateChip tone={next.tone} className={cn("approval-chip", demo.armed && "is-armed", wave && "is-waving")}>
      {wave && (
        <span aria-hidden="true" className={cn("approval-wash", CHIP_WASH[held.tone])} />
      )}
      <span
        className={cn("approval-chip-label relative z-[1]", wave && "is-waving")}
        style={wave ? ({ "--chip-from": CHIP_INK[held.tone], "--chip-to": CHIP_INK[next.tone] } as React.CSSProperties) : undefined}
        onAnimationEnd={(event) => {
          if (event.animationName !== "chip-text-wave") return;
          setHeld(next);
        }}
      >
        {next.label}
      </span>
    </StateChip>
  );
}

function DrawnCheck({ draw }: { draw: boolean }) {
  return (
    <svg
      className="check-draw size-4 shrink-0 text-primary"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      data-draw={draw ? "true" : "false"}
    >
      <path d="M3.5 8.3 6.5 11.3 12.6 4.6" pathLength={1} />
    </svg>
  );
}

export function ApprovalActions({ item, role }: { item: ApprovalRequest; role: Role }) {
  const demo = useDemo();
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const swapRef = useRef<HTMLDivElement>(null);
  const fromHeight = useRef(0);
  const revealRef = useRef<HTMLDivElement>(null);
  const revealInnerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const overlay = demo.overlay.approvals[item.id] as
    | { state: "approved" | "rejected"; resolvedBy: string; note?: string }
    | undefined;
  const just = demo.acted[item.id];

  useLayoutEffect(() => {
    const el = swapRef.current;
    if (!el || !just || !demo.armed || prefersReducedMotion()) return;
    const prev = fromHeight.current;
    const next = el.getBoundingClientRect().height;
    if (prev <= 0 || Math.abs(next - prev) < 1) return;

    el.style.overflow = "hidden";
    el.style.height = `${prev}px`;
    const raf = requestAnimationFrame(() => {
      el.style.transition = "height 200ms var(--ease-out)";
      el.style.height = `${next}px`;
    });
    const clear = () => {
      el.style.height = "";
      el.style.overflow = "";
      el.style.transition = "";
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.propertyName !== "height") return;
      clear();
    };
    el.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(clear, 280);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      el.removeEventListener("transitionend", onEnd);
      clear();
    };
  }, [just, demo.armed]);

  useLayoutEffect(() => {
    const outer = revealRef.current;
    const inner = revealInnerRef.current;
    if (!outer || !inner) return;
    const reduce = prefersReducedMotion();
    const target = open ? inner.offsetHeight : 0;
    if (reduce) {
      outer.style.transition = "none";
      outer.style.height = open ? "auto" : "0px";
      outer.style.opacity = open ? "1" : "0";
      outer.style.overflow = open ? "visible" : "hidden";
      return;
    }
    const from = outer.getBoundingClientRect().height;
    if (Math.abs(from - target) < 1) {
      outer.style.height = open ? "auto" : "0px";
      outer.style.opacity = open ? "1" : "0";
      outer.style.overflow = open ? "visible" : "hidden";
      return;
    }
    const ms = open ? 200 : 150;
    outer.style.transition = "none";
    outer.style.height = `${from}px`;
    outer.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      outer.style.transition = `height ${ms}ms var(--ease-out), opacity ${ms}ms var(--ease-out)`;
      outer.style.height = `${target}px`;
      outer.style.opacity = open ? "1" : "0";
    });
    let settled = false;
    const finish = (event?: TransitionEvent) => {
      if (settled) return;
      if (event && event.propertyName !== "height") return;
      settled = true;
      outer.style.transition = "";
      outer.style.height = open ? "auto" : "0px";
      outer.style.overflow = open ? "visible" : "hidden";
    };
    const onEnd = (event: TransitionEvent) => finish(event);
    outer.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(() => finish(), ms + 80);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      outer.removeEventListener("transitionend", onEnd);
    };
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!just) return;
    statusRef.current?.focus({ preventScroll: true });
  }, [just]);

  // An expired request already says so in its chip; repeating it here was noise.
  if (!overlay && item.state !== "pending") return null;
  if (role !== "operator" && !overlay) {
    return <p className="mt-2 text-[12px] text-muted-foreground">Only the operator can approve this. Switch role to act.</p>;
  }

  const target = { id: item.id, assetId: item.assetId, action: item.action };

  function captureHeight() {
    const el = swapRef.current;
    if (el) fromHeight.current = el.getBoundingClientRect().height;
  }

  const resolved =
    overlay?.state === "approved"
      ? `Approved by ${overlay.resolvedBy}`
      : overlay?.state === "rejected"
        ? `Rejected. ${overlay.note ?? ""}`
        : "";

  return (
    <div ref={swapRef} className={cn("approval-swap mt-2", demo.armed && "is-armed")}>
      <div className="approval-fold" data-open={overlay ? "false" : "true"} inert={overlay ? true : undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              captureHeight();
              demo.approve(target, ACTOR[role], role);
            }}
          >
            Approve
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => {
              captureHeight();
              demo.approve(target, ACTOR[role], role);
            }}
          >
            Approve once
          </Button>
          <Button type="button" variant="outline" size="sm" aria-expanded={open} aria-controls={`reject-${item.id}`} onClick={() => setOpen((value) => !value)}>
            Reject
          </Button>
        </div>
        <div ref={revealRef} id={`reject-${item.id}`} className="reject-reveal" data-open={open ? "true" : "false"} inert={open ? undefined : true}>
          <div ref={revealInnerRef}>
            <form
              className="flex w-full gap-2 px-[3px] pb-[3px] pt-2"
              onSubmit={(event) => {
                event.preventDefault();
                captureHeight();
                demo.reject(target, ACTOR[role], role, note);
              }}
            >
              <label className="sr-only" htmlFor={`why-${item.id}`}>
                Why reject
              </label>
              <input
                ref={inputRef}
                id={`why-${item.id}`}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                required
                className="field flex-1"
                placeholder="Why this is rejected"
              />
              <Button type="submit" variant="destructive" size="sm">
                Confirm reject
              </Button>
            </form>
          </div>
        </div>
      </div>
      <div className="approval-fold" data-open={overlay ? "true" : "false"} inert={overlay ? undefined : true}>
        <p ref={statusRef} tabIndex={-1} role="status" className="approval-status flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {overlay?.state === "approved" && <DrawnCheck draw={just === "approved"} />}
          {resolved}
        </p>
      </div>
    </div>
  );
}
