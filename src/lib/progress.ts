"use client";
import { useCallback, useSyncExternalStore } from "react";

/** Learner progress, kept in this browser only (localStorage). */
export type Progress = {
  completed: Record<string, true>;
  quiz: Record<string, { score: number; total: number }>;
  flags: Record<string, true>;
  /** Cluster-lab steps the learner ticked off, by module: step indexes. */
  steps: Record<string, number[]>;
  /** When each module was first opened (ms since epoch). */
  started: Record<string, number>;
  /** Modules where the learner opened the full solution. */
  solutionViewed: Record<string, true>;
  /** The module opened most recently, for "continue where you left off". */
  last: { slug: string; at: number } | null;
  unlockAll: boolean;
};

const KEY = "csl-progress-v1";
const EVENT = "csl-progress";
const EMPTY: Progress = { completed: {}, quiz: {}, flags: {}, steps: {}, started: {}, solutionViewed: {}, last: null, unlockAll: false };

let cacheRaw: string | null = null;
let cache: Progress = EMPTY;

function read(): Progress {
  const raw = typeof window === "undefined" ? null : window.localStorage.getItem(KEY);
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    cache = sanitize(raw ? JSON.parse(raw) : {});
  } catch {
    cache = EMPTY;
  }
  return cache;
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const slugOk = (k: string) => /^[a-z0-9][a-z0-9-]{0,63}$/.test(k);

/** Keeps only well-formed entries, so old saves and imported files can't break the app. */
export function sanitize(input: unknown): Progress {
  const p = obj(input);
  const trues = (v: unknown) => Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => slugOk(k) && x === true)) as Record<string, true>;
  const quiz: Progress["quiz"] = {};
  for (const [k, v] of Object.entries(obj(p.quiz))) {
    const q = obj(v);
    if (slugOk(k) && Number.isInteger(q.score) && Number.isInteger(q.total) && (q.total as number) > 0) quiz[k] = { score: q.score as number, total: q.total as number };
  }
  const steps: Progress["steps"] = {};
  for (const [k, v] of Object.entries(obj(p.steps)))
    if (slugOk(k) && Array.isArray(v)) steps[k] = [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 200))].sort((a, b) => a - b);
  const started: Progress["started"] = {};
  for (const [k, v] of Object.entries(obj(p.started))) if (slugOk(k) && typeof v === "number" && Number.isFinite(v)) started[k] = v;
  const l = obj(p.last);
  const last = typeof l.slug === "string" && slugOk(l.slug) && typeof l.at === "number" ? { slug: l.slug, at: l.at } : null;
  return { completed: trues(p.completed), quiz, flags: trues(p.flags), steps, started, solutionViewed: trues(p.solutionViewed), last, unlockAll: p.unlockAll === true };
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

export type Status = "locked" | "available" | "in-progress" | "completed";

/** Modules unlock in order inside a track; "unlock all" opens everything (for instructors). */
export function useModuleStatus() {
  const p = useProgress();
  return useCallback(
    (slug: string, prevSlug: string | null): Status => {
      if (p.completed[slug]) return "completed";
      if (p.unlockAll || !prevSlug || p.completed[prevSlug]) return p.started[slug] ? "in-progress" : "available";
      return "locked";
    },
    [p],
  );
}

/** Records that a module was opened (first-open time and "continue where you left off"). */
export function markVisited(slug: string) {
  updateProgress((p) => ({ ...p, started: p.started[slug] ? p.started : { ...p.started, [slug]: Date.now() }, last: { slug, at: Date.now() } }));
}

export function toggleStep(slug: string, index: number) {
  updateProgress((p) => {
    const cur = new Set(p.steps[slug] ?? []);
    if (cur.has(index)) cur.delete(index);
    else cur.add(index);
    return { ...p, steps: { ...p.steps, [slug]: [...cur].sort((a, b) => a - b) } };
  });
}

export function markSolutionViewed(slug: string) {
  updateProgress((p) => (p.solutionViewed[slug] ? p : { ...p, solutionViewed: { ...p.solutionViewed, [slug]: true } }));
}

/** Replaces this browser's progress with an imported backup (already parsed JSON). */
export function importProgress(data: unknown) {
  const payload = obj(data);
  const next = sanitize(payload.progress ?? payload);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
  return next;
}

export function markComplete(slug: string) {
  updateProgress((p) => ({ ...p, completed: { ...p.completed, [slug]: true } }));
}

const noopSubscribe = () => () => {};
/** False during server render and hydration, true once the browser has taken over. */
export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
