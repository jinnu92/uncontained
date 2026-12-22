import "server-only";
import { getModule, listModules } from "@/lib/content";
import type { Quiz } from "@/lib/schema";

/** Questions that point at one module's lab ("the c6 finding", "in this lab") read badly out of context. */
const TIED_TO_A_LAB = /\b(c\d|k8s-\d+|this (lab|module)|the lab)\b/i;

/** Draws a random set of questions from every module quiz in a track. Each explanation names its module. */
export async function drawReview(trackId: string, size: number): Promise<{ quiz: Quiz; modules: number }> {
  const mods = (await listModules()).filter((m) => m.track === trackId && m.hasQuiz);
  const pool: Quiz = [];
  for (const m of mods) {
    const full = await getModule(m.slug);
    for (const q of full?.quiz ?? []) {
      if (TIED_TO_A_LAB.test(q.question)) continue; // only makes sense inside its own module
      pool.push({ ...q, explanation: `**Module ${String(m.order).padStart(2, "0")} · ${m.title}.** ${q.explanation}` });
    }
  }
  // Fisher–Yates, so every visit gets a fresh set and the review can be retaken.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return { quiz: pool.slice(0, size), modules: mods.length };
}
