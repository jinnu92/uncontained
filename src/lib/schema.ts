import { z } from "zod";

/** Slugs are folder names under content/modules; the same rule guards every API route. */
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const slugSchema = z.string().regex(SLUG_RE, "slug must be lowercase letters, digits and dashes");

export const trackSchema = z.object({
  id: z.string().regex(SLUG_RE),
  title: z.string().min(1),
  summary: z.string().min(1),
  accent: z.enum(["cyan", "violet"]),
  /** false: optional (e.g. Foundations); the certificate counts only required tracks. */
  required: z.boolean().default(true),
  /** true: new content still waiting for an expert review; shown as "Beta · under review". */
  beta: z.boolean().default(false),
});
export const tracksSchema = z.array(trackSchema).min(1);

export const labSchema = z.object({
  /** mock-terminal: the in-browser terminal answers from lab/mock.json (real engine in step 2).
   *  external: the learner works in their own kind + Kubernetes Goat lab; steps come from lab/steps.json. */
  type: z.enum(["mock-terminal", "external"]),
  brief: z.string().min(1),
  /** flag: submit a captured value. fix: run the hardening fix, then verify. none: no lab check. */
  verify: z.enum(["flag", "fix", "none"]),
  flagSha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  flagHint: z.string().optional(),
  /** Step 2: labs that break container boundaries must never run on plain Docker-in-Docker. */
  isolation: z.enum(["standard", "sandboxed"]).default("standard"),
}).refine((l) => l.verify !== "flag" || !!l.flagSha256, { message: "verify 'flag' needs flagSha256" });

export const moduleSchema = z.object({
  title: z.string().min(1),
  track: z.string().regex(SLUG_RE),
  order: z.number().int().min(1),
  summary: z.string().min(1),
  /** "By the end of this module you can …": 3–4 concrete, checkable outcomes shown at the top of the lesson. */
  objectives: z.array(z.string().min(1).max(160)).min(2).max(5).optional(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  minutes: z.number().int().min(5).max(480),
  tags: z.array(z.string()).default([]),
  lab: labSchema,
});

export const quizSchema = z.array(
  z.object({
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(2).max(6),
    answer: z.number().int().min(0),
    explanation: z.string().min(1),
  }).refine((q) => q.answer < q.options.length, { message: "answer index is out of range" }),
);

export const termsSchema = z.array(
  z.object({
    term: z.string().min(1),
    group: z.string().default("Key terms"),
    definition: z.string().min(1),
    example: z.string().min(1),
    inPractice: z.string().optional(),
  }),
);

export const mockSchema = z.object({
  hostname: z.string().default("lab"),
  prompt: z.string().default("root@lab:/# "),
  boot: z.array(z.string()).default([]),
  /** Progressive hints: each `hint` command reveals the next one; put the exact command last. */
  hints: z.array(z.string().min(1)).min(1),
  commands: z.array(
    z.object({
      cmd: z.array(z.string().min(1)).min(1),
      out: z.string(),
      /** Output once the fix has been applied in this session (lets learners re-test). */
      outFixed: z.string().optional(),
      /** Running this command counts as applying the fix (verify: "fix"). */
      fix: z.boolean().optional(),
    }),
  ),
  fixMessage: z.string().optional(),
});

export const stepsSchema = z.array(
  z.object({ title: z.string().min(1), cmd: z.string().optional(), see: z.string().optional(), why: z.string().optional() }),
);

/** Opt-in walkthrough for learners who are stuck (lab/solution.json). Never contains flag values. */
export const solutionSchema = z.array(
  z.object({ title: z.string().min(1), cmd: z.string().optional(), explain: z.string().min(1) }),
).min(1);

export const referencesSchema = z.array(
  z.object({
    kind: z.enum(["incident", "standard", "tool", "guide"]),
    title: z.string().min(1),
    url: z.string().url().refine((u) => u.startsWith("https://"), { message: "use an https:// link" }),
    publisher: z.string().min(1),
    year: z.number().int().min(1990).max(2100).optional(),
    /** What in the lesson this source backs up. */
    supports: z.string().min(1),
  }),
);

export type Track = z.infer<typeof trackSchema>;
export type ModuleMeta = z.infer<typeof moduleSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type Terms = z.infer<typeof termsSchema>;
export type MockLab = z.infer<typeof mockSchema>;
export type Steps = z.infer<typeof stepsSchema>;
export type Solution = z.infer<typeof solutionSchema>;
export type References = z.infer<typeof referencesSchema>;
