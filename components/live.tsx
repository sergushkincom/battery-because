"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { matchesBaked, type ScreenId } from "@/lib/baked";
import { queryFromLocation, useLiveQuery } from "@/lib/live-query";
import type { ReplayProps } from "@/components/replay";

export function Live({ screen, children }: { screen: ScreenId; children: ReactNode }) {
  const q = useLiveQuery();
  const [Replay, setReplay] = useState<((props: ReplayProps) => ReactNode) | null>(null);
  const urlQuery = typeof window === "undefined" ? q : queryFromLocation();
  const baked = matchesBaked(screen, urlQuery) && matchesBaked(screen, q);

  useLayoutEffect(() => {
    const live = queryFromLocation();
    if (matchesBaked(screen, live)) {
      document.documentElement.classList.remove("query-wait");
      return;
    }
    if (!Replay) document.documentElement.classList.add("query-wait");
    let cancel = false;
    import("@/components/replay").then((mod) => {
      if (!cancel) setReplay(() => mod.Replay);
    });
    return () => {
      cancel = true;
    };
  }, [screen, q, Replay]);

  if (baked || !Replay) return children;
  return <Replay screen={screen} q={q} />;
}
