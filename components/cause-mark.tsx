import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One hand-drawn underline for the named cause.
 * Reference only: Magic UI Highlighter (MIT) marks a phrase with a marker stroke.
 * This file does not copy that source. The stroke is a single SVG path in CSS.
 */
export function CauseMark({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <mark className={cn("cause-mark", className)}>
      <span className="cause-mark-text">{children}</span>
      <svg className="cause-mark-stroke" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 7.2 C 18 4.4, 36 8.6, 58 6.1 S 96 4.2, 118 6.8" pathLength={1} />
      </svg>
    </mark>
  );
}
