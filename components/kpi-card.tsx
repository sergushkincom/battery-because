"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MotionIcon } from "@/components/motion-icons";
import { formatCount, type CountKind, type Locale } from "@/lib/format";
import { cn } from "@/lib/utils";

const COUNT_MS = 880;

type Phase = "ssr" | "ready" | "wait" | "run" | "in";
type Tone = "up" | "down" | "flat" | "attention";

type Props = {
  id: string;
  label: string;
  meta: string;
  reason: ReactNode;
  tone?: Tone;
  locale: Locale;
  /** A machine-made figure that sits with this card, such as the plan the gap is measured against. */
  source?: ReactNode;
  /** Layout classes from the grid, such as a column span or an order change. */
  className?: string;
  /** Strip cells sit inside one shared card. Default is a standalone card. */
  variant?: "card" | "strip";
} & ({ kind: CountKind; target: number } | { kind: "static"; text: string });

function easeOut(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function KpiCard(props: Props) {
  const { id, label, meta, reason, tone = "flat", locale, className, source, variant = "card" } = props;
  const counting = props.kind !== "static";
  const target = props.kind === "static" ? 0 : props.target;
  const kind = props.kind;
  const [amount, setAmount] = useState(target);
  const [phase, setPhase] = useState<Phase>("ssr");
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!counting || kind === "static") return;
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let cancelled = false;
    let seen: IntersectionObserver | null = null;

    const finish = (next: "ready" | "in") => {
      if (cancelled) return;
      setAmount(target);
      setPhase(next);
    };

    const run = () => {
      if (cancelled) return;
      const started = performance.now();
      setPhase("run");
      const step = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, (now - started) / COUNT_MS);
        if (t >= 1) {
          finish("in");
          return;
        }
        setAmount(target * easeOut(t));
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const arm = () => {
      if (cancelled) return;
      if (reduced.matches || target === 0) {
        finish("ready");
        return;
      }
      setAmount(0);
      setPhase("wait");
      seen = new IntersectionObserver(
        (entries) => {
          if (cancelled || !entries.some((entry) => entry.isIntersecting)) return;
          seen?.disconnect();
          run();
        },
        { threshold: 0.2 },
      );
      seen.observe(el);
    };

    const onReduce = () => {
      if (!reduced.matches || cancelled) return;
      cancelAnimationFrame(raf);
      seen?.disconnect();
      setAmount(target);
      setPhase("ready");
      cancelled = true;
    };

    reduced.addEventListener("change", onReduce);
    arm();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      seen?.disconnect();
      reduced.removeEventListener("change", onReduce);
    };
  }, [counting, kind, target, locale]);

  const finalText = props.kind === "static" ? props.text : formatCount(props.kind, props.target, props.target, locale);
  const shown =
    props.kind === "static" || phase === "ssr" || phase === "ready" || phase === "in"
      ? finalText
      : formatCount(props.kind, props.target, amount, locale);
  const metaClass =
    tone === "up" ? "text-up" : tone === "down" ? "text-down" : tone === "attention" ? "text-needs" : "text-muted-foreground";
  const ticking = phase === "wait" || phase === "run";

  return (
    <article
      ref={ref}
      className={cn(variant === "strip" ? "kpi-cell flex flex-col p-3 md:px-4 md:py-3" : "card flex flex-col p-3 md:p-4", className)}
      data-kpi={id}
    >
      <h2 className="label">{label}</h2>
      <p className="num mt-1 whitespace-nowrap text-[20px] font-medium leading-6 tracking-[-0.02em] md:mt-2 md:text-[26px] md:leading-[30px]">
        <span className="inline-grid">
          <span className="invisible col-start-1 row-start-1" aria-hidden="true">
            {finalText}
          </span>
          <span
            className="col-start-1 row-start-1"
            data-shown
            data-zero={props.kind === "static" ? undefined : formatCount(props.kind, props.target, 0, locale)}
            aria-hidden={ticking || undefined}
            suppressHydrationWarning
          >
            {shown}
          </span>
        </span>
        {ticking ? <span className="sr-only">{finalText}</span> : null}
      </p>
      <p className={cn("motion-host num mt-1 flex items-center gap-1.5 text-[12px] font-medium", metaClass)}>
        {tone === "attention" ? <MotionIcon name="needs-attention" size={14} /> : null}
        {meta}
      </p>
      {source ? <div className="mt-1 flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">{source}</div> : null}
      <p
        className={cn(
          "kpi-reason mt-2 text-[12px] leading-[18px] text-muted-foreground",
          variant === "strip" ? "md:mt-2" : "border-t border-border pt-2 md:mt-3 md:line-clamp-3 md:pt-3",
        )}
        data-state={phase}
        suppressHydrationWarning
      >
        {reason}
      </p>
    </article>
  );
}
