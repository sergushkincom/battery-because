"use client";

import { useSyncExternalStore } from "react";
import { BAKED_QUERY } from "@/lib/baked";
import { readQuery, type ViewQuery } from "@/lib/query";

/**
 * The page HTML is the owner / Kestrel / 7-day book, baked at build time.
 * The bridge copies the real query into this store before paint.
 */
export type LiveState = { q: ViewQuery; raw: string };

const INITIAL: LiveState = { q: BAKED_QUERY, raw: "" };

let current: LiveState = INITIAL;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): LiveState {
  return current;
}

function getServerSnapshot(): LiveState {
  return INITIAL;
}

const FIELDS = ["role", "portfolio", "period", "locale", "date", "from", "to", "compare", "focus", "q", "audience", "asset"] as const;

export function sameQuery(a: ViewQuery, b: ViewQuery): boolean {
  return FIELDS.every((key) => a[key] === b[key]);
}

export function publishLiveQuery(q: ViewQuery, raw: string) {
  if (current.raw === raw && sameQuery(current.q, q)) return;
  current = { q, raw };
  for (const listener of listeners) listener();
}

export function queryFromLocation(): ViewQuery {
  return readQuery(Object.fromEntries(new URLSearchParams(window.location.search).entries()));
}

function useLiveState(): LiveState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useLiveQuery(): ViewQuery {
  return useLiveState().q;
}

/** `raw` is the query string the shell copies when it builds a link. */
export function useLiveSearch(): LiveState {
  return useLiveState();
}
