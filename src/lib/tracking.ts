import type { Progress } from "./progress";

export type TrackedModule = { slug: string; stepCount: number; hasQuiz: boolean };

/**
 * How far a learner is through one module, 0–100. Completed is 100. Otherwise: opening it counts 10,
 * the lab 50 (ticked steps for cluster labs, the flag for flag labs) and the quiz 40 (best score).
 */
export function moduleProgress(p: Progress, m: TrackedModule): number {
  if (p.completed[m.slug]) return 100;
  let pct = p.started[m.slug] ? 10 : 0;
  if (m.stepCount > 0) pct += 50 * Math.min(1, (p.steps[m.slug]?.length ?? 0) / m.stepCount);
  else if (p.flags[m.slug]) pct += 50;
  const q = p.quiz[m.slug];
  if (m.hasQuiz && q) pct += 40 * (q.score / q.total);
  return Math.min(99, Math.round(pct));
}
