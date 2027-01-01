"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { createPortal } from "react-dom";
import type { MadeFact, MadeKind } from "@/lib/provenance";
import { cn } from "@/lib/utils";

/**
 * A source label that opens an explainability popover.
 *
 * The interaction follows the AI label in carbon-design-system/carbon
 * (Apache-2.0): a click or keyboard focus opens the callout. Escape dismisses
 * it. This file does not copy that source. The visible text names where the
 * number comes from, instead of a purple AI stamp.
 *
 * The callout is portaled so it can sit beside a number inside a paragraph
 * without nesting a heading there.
 *
 * Pattern reference, Apache License 2.0, Copyright IBM Corp. 2016, 2026:
 * https://github.com/carbon-design-system/carbon/blob/main/packages/react/src/components/AILabel/index.tsx
 */

const SOURCE_WORD: Record<MadeKind, string> = {
  plan: "from plan",
  forecast: "from forecast",
  bid: "from bid",
  benchmark: "from hindsight",
};

const TABBABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export function AiMark({ fact, className }: { fact: MadeFact; className?: string }) {
  const reactId = useId();
  const titleId = `${reactId}-title`;
  const dialogId = `${reactId}-dialog`;
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const pointer = useRef(false);
  const suppressFocus = useRef(false);
  const [open, setOpen] = useState(false);

  function containsNode(node: Node | null) {
    if (!node) return false;
    return Boolean(rootRef.current?.contains(node) || popRef.current?.contains(node));
  }

  function nextAfterButton(): HTMLElement | undefined {
    const button = buttonRef.current;
    const pop = popRef.current;
    if (!button) return;
    const nodes = [...document.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => {
      if (pop?.contains(el)) return false;
      const style = getComputedStyle(el);
      return style.visibility !== "hidden" && style.display !== "none";
    });
    return nodes[nodes.indexOf(button) + 1];
  }

  useLayoutEffect(() => {
    if (!open) return;
    const pop = popRef.current;
    const button = buttonRef.current;
    if (!pop || !button) return;

    const place = () => {
      const rect = button.getBoundingClientRect();
      const width = Math.min(288, window.innerWidth - 16);
      let left = rect.left;
      if (left + width > window.innerWidth - 8) left = window.innerWidth - 8 - width;
      if (left < 8) left = 8;
      pop.style.width = `${width}px`;
      const height = pop.offsetHeight;
      let top = rect.bottom + 6;
      if (top + height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - 8 - height);
      pop.style.top = `${top}px`;
      pop.style.left = `${left}px`;
      pop.classList.add("is-placed");
    };

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (containsNode(event.target as Node | null)) return;
      setOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        if (document.activeElement !== buttonRef.current) {
          suppressFocus.current = true;
          buttonRef.current?.focus();
        }
        return;
      }
      if (event.key !== "Tab") return;
      const link = popRef.current?.querySelector("a");
      const button = buttonRef.current;
      if (!link || !button) return;
      const active = document.activeElement;
      if (!event.shiftKey && active === button) {
        event.preventDefault();
        link.focus();
      } else if (event.shiftKey && active === link) {
        event.preventDefault();
        button.focus();
      } else if (!event.shiftKey && popRef.current?.contains(active)) {
        event.preventDefault();
        const next = nextAfterButton();
        setOpen(false);
        next?.focus();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  function onBlur(event: FocusEvent) {
    pointer.current = false;
    if (containsNode(event.relatedTarget as Node | null)) return;
    setOpen(false);
  }

  const dialog = open ? (
    <div
      ref={popRef}
      id={dialogId}
      role="dialog"
      aria-labelledby={titleId}
      onBlur={onBlur}
      className="ai-mark-pop fixed z-40 max-h-[calc(100vh-16px)] overflow-y-auto rounded-[8px] border border-border bg-card p-3 text-left font-sans text-[13px] font-normal normal-case tracking-normal text-foreground shadow-[var(--shadow-pop)]"
    >
      <h2 id={titleId} className="text-[13px] font-medium leading-5">
        How this number was made
      </h2>
      <p className="mt-1 flex items-baseline justify-between gap-3">
        <span className="font-medium">{fact.subject}</span>
        <span className="num">{fact.amount}</span>
      </p>
      <p className="label mt-3">Inputs</p>
          <dl className="mt-1 grid gap-1">
            {fact.inputs.map((row) =>
              row.value.length > 28 ? (
                <div key={row.label}>
                  <dt className="text-[12px] text-muted-foreground">{row.label}</dt>
                  <dd className="text-[12px] leading-[18px]">{row.value}</dd>
                </div>
              ) : (
                <div key={row.label} className="flex items-baseline justify-between gap-3">
                  <dt className="text-[12px] text-muted-foreground">{row.label}</dt>
                  <dd className="num text-right text-[12px]">{row.value}</dd>
                </div>
              ),
            )}
          </dl>
      <p className="mt-2 text-[12px] leading-[18px] text-muted-foreground">{fact.method}</p>
      <p className="label mt-3">Ran</p>
      <p className="mt-1 text-[12px] leading-[18px] text-muted-foreground">{fact.ranAt}</p>
      <p className="label mt-3">Confidence</p>
      <p className="mt-1 font-medium">{fact.confidence}</p>
      <p className="text-[12px] leading-[18px] text-muted-foreground">{fact.confidenceNote}</p>
      <Link className="link mt-3 inline-block text-[12px]" href={fact.whyHref}>
        {fact.whyLabel}
      </Link>
    </div>
  ) : null;

  return (
    <span ref={rootRef} className={cn("ai-mark relative inline-flex", className)} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        className="ai-mark-button relative inline-flex h-6 shrink-0 items-center justify-center rounded-[6px] px-1 font-sans text-[12px] font-medium leading-none text-muted-foreground underline decoration-border-strong underline-offset-2 hover:text-foreground"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-haspopup="dialog"
        aria-label={`${SOURCE_WORD[fact.kind]}. How this ${fact.spoken}, ${fact.amount}, was made`}
        data-made={fact.kind}
        onPointerDown={() => {
          pointer.current = true;
        }}
        onFocus={() => {
          if (pointer.current || suppressFocus.current) {
            suppressFocus.current = false;
            return;
          }
          setOpen(true);
        }}
        onClick={() => {
          pointer.current = false;
          setOpen((value) => !value);
        }}
      >
        {SOURCE_WORD[fact.kind]}
      </button>
      {dialog && typeof document !== "undefined" ? createPortal(dialog, document.body) : null}
    </span>
  );
}
