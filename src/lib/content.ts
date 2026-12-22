import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { z } from "zod";
import {
  SLUG_RE, moduleSchema, mockSchema, quizSchema, referencesSchema, solutionSchema, stepsSchema, termsSchema, tracksSchema,
  type ModuleMeta, type MockLab, type Quiz, type References, type Solution, type Steps, type Terms, type Track,
} from "./schema";

/** Content is read at request time, so editing files under content/ needs no rebuild. */
export const CONTENT_DIR = process.env.CONTENT_DIR ?? path.join(process.cwd(), "content");
const MODULES_DIR = path.join(CONTENT_DIR, "modules");

export class ContentError extends Error {}

async function readJson<S extends z.ZodType>(file: string, schema: S, optional = false): Promise<z.output<S> | null> {
  let raw: string;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch {
    if (optional) return null;
    throw new ContentError(`Missing content file: ${path.relative(CONTENT_DIR, file)}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new ContentError(`Invalid JSON in ${path.relative(CONTENT_DIR, file)}: ${(e as Error).message}`);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
    throw new ContentError(`Invalid ${path.relative(CONTENT_DIR, file)}:\n${issues}`);
  }
  return parsed.data;
}

export type ModuleSummary = ModuleMeta & { slug: string; hasQuiz: boolean; /** Steps in lab/steps.json (cluster labs), for progress tracking. */ stepCount: number };

export async function getTracks(): Promise<Track[]> {
  return (await readJson(path.join(CONTENT_DIR, "tracks.json"), tracksSchema))!;
}

export async function listModules(): Promise<ModuleSummary[]> {
  const tracks = await getTracks();
  const trackIds = new Set(tracks.map((t) => t.id));
  const entries = await fs.readdir(MODULES_DIR, { withFileTypes: true });
  const mods: ModuleSummary[] = [];
  for (const e of entries) {
    if (!e.isDirectory() || !SLUG_RE.test(e.name)) continue;
    const dir = path.join(MODULES_DIR, e.name);
    const meta = (await readJson(path.join(dir, "module.json"), moduleSchema))!;
    if (!trackIds.has(meta.track)) throw new ContentError(`modules/${e.name}/module.json: unknown track "${meta.track}"`);
    const hasQuiz = await fs.access(path.join(dir, "quiz.json")).then(() => true, () => false);
    const stepCount = (await readJson(path.join(dir, "lab", "steps.json"), stepsSchema, true))?.length ?? 0;
    mods.push({ ...meta, slug: e.name, hasQuiz, stepCount });
  }
  const order = new Map(tracks.map((t, i) => [t.id, i]));
  return mods.sort((a, b) => order.get(a.track)! - order.get(b.track)! || a.order - b.order);
}

export type ModuleDetail = ModuleSummary & {
  mdx: string;
  quiz: Quiz;
  terms: Terms;
  mock: MockLab | null;
  steps: Steps;
  references: References;
  /** Opt-in walkthrough (lab/solution.json). */
  solution: Solution;
  /** Optional answer key (debrief.mdx), shown only after the module is completed. */
  debrief: string | null;
  prev: ModuleSummary | null;
  next: ModuleSummary | null;
};

export async function getModule(slug: string): Promise<ModuleDetail | null> {
  if (!SLUG_RE.test(slug)) return null;
  const all = await listModules();
  const idx = all.findIndex((m) => m.slug === slug);
  if (idx < 0) return null;
  const meta = all[idx];
  const sameTrack = all.filter((m) => m.track === meta.track);
  const pos = sameTrack.findIndex((m) => m.slug === slug);
  const dir = path.join(MODULES_DIR, slug);
  const [mdx, quiz, terms, mock, steps, references, solution] = await Promise.all([
    fs.readFile(path.join(dir, "lesson.mdx"), "utf8").catch(() => {
      throw new ContentError(`Missing content file: modules/${slug}/lesson.mdx`);
    }),
    readJson(path.join(dir, "quiz.json"), quizSchema, true),
    readJson(path.join(dir, "terms.json"), termsSchema, true),
    meta.lab.type === "mock-terminal" ? readJson(path.join(dir, "lab", "mock.json"), mockSchema) : Promise.resolve(null),
    readJson(path.join(dir, "lab", "steps.json"), stepsSchema, true),
    readJson(path.join(dir, "references.json"), referencesSchema, true),
    readJson(path.join(dir, "lab", "solution.json"), solutionSchema, true),
  ]);
  const debrief = await fs.readFile(path.join(dir, "debrief.mdx"), "utf8").catch(() => null);
  return {
    ...meta,
    mdx,
    quiz: quiz ?? [],
    terms: terms ?? [],
    mock,
    steps: steps ?? [],
    references: references ?? [],
    solution: solution ?? [],
    debrief,
    prev: sameTrack[pos - 1] ?? null,
    next: sameTrack[pos + 1] ?? null,
  };
}
