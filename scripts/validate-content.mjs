#!/usr/bin/env node
// Validates everything under content/ before you open a merge request:  npm run validate
// Checks every JSON file against the app's schemas, that lesson.mdx compiles, and that slugs/tracks line up.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import * as S from "../src/lib/schema.ts";

const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..", process.env.CONTENT_DIR ?? "content");
const errors = [];
const fail = (file, msg) => errors.push(`${path.relative(root, file)}: ${msg}`);

function json(file, schema, optional = false) {
  if (!existsSync(file)) return optional ? null : (fail(file, "missing"), null);
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return fail(file, `invalid JSON: ${e.message}`), null;
  }
  const r = schema.safeParse(data);
  if (!r.success) r.error.issues.forEach((i) => fail(file, `${i.path.join(".") || "(root)"}: ${i.message}`));
  return r.success ? r.data : null;
}

const tracks = json(path.join(root, "tracks.json"), S.tracksSchema) ?? [];
const trackIds = new Set(tracks.map((t) => t.id));
const orders = new Map();
const dirs = readdirSync(path.join(root, "modules"), { withFileTypes: true }).filter((d) => d.isDirectory());

for (const d of dirs) {
  const dir = path.join(root, "modules", d.name);
  if (!S.SLUG_RE.test(d.name)) fail(dir, "folder name must be lowercase letters, digits and dashes (it is the URL slug)");
  const mod = json(path.join(dir, "module.json"), S.moduleSchema);
  json(path.join(dir, "quiz.json"), S.quizSchema, true);
  json(path.join(dir, "terms.json"), S.termsSchema, true);
  json(path.join(dir, "references.json"), S.referencesSchema, true);
  if (mod) {
    if (!mod.objectives?.length) fail(path.join(dir, "module.json"), "add 3–4 \"objectives\" (what the learner can do by the end)");
    if (!trackIds.has(mod.track)) fail(path.join(dir, "module.json"), `unknown track "${mod.track}"`);
    const key = `${mod.track}#${mod.order}`;
    if (orders.has(key)) fail(path.join(dir, "module.json"), `order ${mod.order} is already used by ${orders.get(key)}`);
    orders.set(key, d.name);
    if (mod.lab.type === "mock-terminal") json(path.join(dir, "lab", "mock.json"), S.mockSchema);
    const solFile = path.join(dir, "lab", "solution.json");
    const sol = json(solFile, S.solutionSchema);
    if (sol && /CSL\{(?!\.\.\.\})/.test(readFileSync(solFile, "utf8"))) fail(solFile, "must not contain a flag value (write CSL{...} instead)");
    if (sol && mod.lab.type === "mock-terminal") {
      const accepted = new Set(JSON.parse(readFileSync(path.join(dir, "lab", "mock.json"), "utf8")).commands.flatMap((c) => c.cmd));
      for (const st of sol)
        for (const line of (st.cmd ?? "").split("\n").map((l) => l.trim()).filter(Boolean))
          if (!accepted.has(line)) fail(solFile, `step "${st.title}": the simulated terminal does not accept \`${line}\``);
    }
    if (mod.lab.type === "external") json(path.join(dir, "lab", "steps.json"), S.stepsSchema);
    if (mod.lab.verify === "fix" && mod.lab.type === "mock-terminal") {
      const mock = JSON.parse(readFileSync(path.join(dir, "lab", "mock.json"), "utf8"));
      if (!mock.commands?.some((c) => c.fix)) fail(path.join(dir, "lab", "mock.json"), 'verify is "fix" but no command has "fix": true');
    }
  }
  const lesson = path.join(dir, "lesson.mdx");
  if (!existsSync(lesson)) fail(lesson, "missing");
  for (const f of [lesson, path.join(dir, "debrief.mdx")]) {
    if (!existsSync(f)) continue;
    try {
      await compile(readFileSync(f, "utf8"), { remarkPlugins: [remarkGfm] });
    } catch (e) {
      fail(f, `MDX error: ${e.message}`);
    }
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`✓ content OK: ${tracks.length} tracks, ${dirs.length} modules`);
