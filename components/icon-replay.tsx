"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Plays a status icon once when its status changes after the first paint.
 * Hover and focus are CSS. The first value does not play, so a reload stays still.
 */
export function IconReplay({
  status,
  when = "any",
  hidden = false,
  className,
  children,
}: {
  status: string;
  /** "current" plays only when the item becomes the current one. */
  when?: "any" | "current";
  hidden?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [seen, setSeen] = useState(status);
  const [hot, setHot] = useState(false);

  if (seen !== status) {
    const play = when === "current" ? status === "current" : true;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSeen(status);
    if (play && !reduce) setHot(true);
  }

  useEffect(() => {
    if (!hot) return;
    const id = window.setTimeout(() => setHot(false), 700);
    return () => window.clearTimeout(id);
  }, [hot, seen]);

  return (
    <span key={seen} className={cn(hidden ? "hidden" : "inline-flex shrink-0", hot && "is-playing", className)}>
      {children}
    </span>
  );
}
