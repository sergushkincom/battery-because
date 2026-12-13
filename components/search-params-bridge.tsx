"use client";

import { useLayoutEffect } from "react";
import { useSearchParams } from "next/navigation";
import { publishLiveQuery } from "@/lib/live-query";
import { readQuery } from "@/lib/query";

/** Keeps the baked page on the CDN and copies the URL into the live query. */
export function SearchParamsBridge() {
  const sp = useSearchParams();
  useLayoutEffect(() => {
    publishLiveQuery(readQuery(Object.fromEntries(sp.entries())), sp.toString());
  }, [sp]);
  return null;
}
