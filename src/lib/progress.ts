"use client";
import { useCallback, useSyncExternalStore } from "react";

/** Learner progress, kept in this browser only (localStorage). */
export type Progress = {
  completed: Record<string, true>;
  quiz: Record<string, { score: number; total: number }>;
  flags: Record<string, true>;
  unlockAll: boolean;
};

const KEY = "csl-progress-v1";
const EVENT = "csl-progress";
const EMPTY: Progress = { completed: {}, quiz: {}, flags: {}, unlockAll: false };

let cacheRaw: string | null = null;
let cache: Progress = EMPTY;

function read(): Progress {
  const raw = typeof window === "undefined" ? null : window.localStorage.getItem(KEY);
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    const p = raw ? (JSON.parse(raw) as Partial<Progress>) : {};
    cache = {
      completed: p.completed ?? {},
      quiz: p.quiz ?? {},
      flags: p.flags ?? {},
      unlockAll: !!p.unlockAll,
    };
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function updateProgress(fn: (p: Progress) => Progress) {
  const next = fn(read());
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function resetProgress() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export type Status = "locked" | "available" | "completed";

/** Modules unlock in order inside a track; "unlock all" opens everything (for instructors). */
export function useModuleStatus() {
  const p = useProgress();
  return useCallback(
    (slug: string, prevSlug: string | null): Status => {
      if (p.completed[slug]) return "completed";
      if (p.unlockAll || !prevSlug || p.completed[prevSlug]) return "available";
      return "locked";
    },
    [p],
  );
}

export function markComplete(slug: string) {
  updateProgress((p) => ({ ...p, completed: { ...p.completed, [slug]: true } }));
}

const noopSubscribe = () => () => {};
/** False during server render and hydration, true once the browser has taken over. */
export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
