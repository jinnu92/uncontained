#!/usr/bin/env node
// One-time converter: the original HTML course (lessons-a/b/c.js) -> content/modules/k8s-NN-*/
//   node scripts/port-k8s-course.mjs <path-to-old-course-folder>
// Already run. Since then modules were reordered by hand (supply chain is now k8s-05; assume breach,
// network and escape moved to k8s-06..08) and edited: do not re-run it over content/.
// The old files are read as data in a sandbox (node:vm), never imported.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

const src = process.argv[2];
if (!src) {
  console.error("usage: node scripts/port-k8s-course.mjs <old-course-folder>");
  process.exit(1);
}
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "content", "modules");

const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ["lessons-a.js", "lessons-b.js", "lessons-c.js"]) {
  vm.runInContext(readFileSync(path.join(src, f), "utf8"), sandbox, { filename: f, timeout: 1000 });
}
const LESSONS = sandbox.window.LESSONS;
const COMPARE = sandbox.window.COMPARE ?? [];

// Flags: only SHA-256 hashes of the real Kubernetes Goat v2.3.0 values (hashed from a running lab).
const FLAGS = {
  4: { sha: "1bf8dc4bcb8d7cb158baaefa818209aac72ba9e266d04ba63c3eb319cf3792a1", hint: "the content of the “deleted” secret.txt" },
  5: { sha: "24169fc72503e2dfed0f90ab792b8cd32045bb927f154dfad620423e0924b466", hint: "the decoded vault API key the stolen token can read" },
  6: { sha: "aaa05964055350d6671fa7686669626631e68318faad6f7e0713033fa5ae73bb", hint: "the decoded secret returned through the SSRF" },
  7: { sha: "d3823a93ffe7b39840d6538b0618f6f63a22a6c8488495510bb50cc9e9a29df8", hint: "the vault key in system-monitor's environment" },
  8: { sha: "c314502452cfa7d3e4501c3890d37d613034fce9c9e40b8080fc36379694b3bb", hint: "the API_KEY baked into the users-repo image" },
};
const BRIEF = {
  4: "Hunt for secrets in the places they usually leak: Secrets, annotations, environment variables, exposed source code and old image layers. Submit the value of the file that was “deleted” from the hidden-in-layers image.",
  5: "Pretend the web app in hunger-check was hacked. From inside the pod, use its ServiceAccount token against the API server. Submit the decoded vault API key the token lets you read.",
  6: "Reach services you shouldn't: an unauthenticated Redis in another namespace, then cloud-style metadata through an SSRF. Submit the decoded secret the SSRF returns.",
  7: "Escape from a privileged pod to the node it runs on. Submit the vault key you find in that pod's environment on the way.",
  8: "Explore an unauthenticated private registry and read an image's configuration. Submit the API key baked into the users-repo image.",
};

const slugify = (s) => s.toLowerCase().replace(/[“”"':?,]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");

/** Escape MDX-significant characters outside `code` spans. */
function mdx(text) {
  return text
    .split(/(`[^`]*`)/g)
    .map((part) => (part.startsWith("`") ? part : part.replace(/[{}]/g, (c) => `\\${c}`).replace(/</g, "&lt;").replace(/>/g, "&gt;")))
    .join("");
}

/** Old-course paths -> this project. */
function fixCmd(cmd) {
  return cmd
    .replace("cd <your lab folder>", "cd <this project folder>")
    .replace('"$PWD/kubeconfig-local"', '"$PWD/.lab/kubeconfig-local"')
    .replace(
      "# with the lab toolkit (pinned image, cleans up after itself):\nENGAGEMENT=lab-seclab scripts/run-all-scans.sh",
      "kubectl apply -f lab/tools/kube-bench-job.yaml\nkubectl wait --for=condition=complete job/kube-bench --timeout=180s\nkubectl logs job/kube-bench > kube-bench.txt\ngrep -A5 '== Summary total ==' kube-bench.txt\nkubectl delete job kube-bench",
    );
}
const fixSee = (s) => s.replace("in `kube-bench-*.txt`", "in `kube-bench.txt`");

const DIFF = (id) => (id <= 3 ? "Beginner" : "Intermediate");

for (const L of LESSONS) {
  const slug = `k8s-${String(L.id).padStart(2, "0")}-${slugify(L.title)}`;
  const dir = path.join(OUT, slug);
  mkdirSync(path.join(dir, "lab"), { recursive: true });
  const flag = FLAGS[L.id];

  const meta = {
    title: L.title,
    track: "kubernetes",
    order: L.id,
    summary: L.goal,
    difficulty: DIFF(L.id),
    minutes: parseInt(L.time, 10) || 45,
    tags: [L.phase.replace(/^Phase [\d–-]+ · /, ""), ...L.owasp.map((o) => `OWASP ${o}`)],
    lab: {
      type: "external",
      brief: BRIEF[L.id] ?? "Work through the steps below in your own practice cluster. Copy each command, run it, and compare what you see with the expected result.",
      verify: flag ? "flag" : "none",
      ...(flag ? { flagSha256: flag.sha, flagHint: flag.hint } : {}),
      isolation: "standard",
    },
  };

  const md = [];
  md.push(`<Callout type="note" title="${L.phase}">`, "", "Theory is on this side: read it, check the keywords, then answer the questions. The **practical steps are in the lab pane** on the right (the **Lab** tab on a phone). Type each command yourself in your practice cluster.", "", "</Callout>", "");
  md.push("## What you will do", "", ...L.steps.map((s, i) => `${i + 1}. ${mdx(s.h)}`), "");
  if (L.incident) md.push(`<Callout type="incident" title="${mdx(L.incident.title).replace(/"/g, "&quot;")}">`, "", mdx(L.incident.text), "", "</Callout>", "");
  if (L.compare && COMPARE.length) {
    md.push("## Tools vs manual testing", "", "What kubescape (NSA framework) and trivy reported for the issues you found by hand in earlier lessons. **y** = found, **p** = partly, **n** = missed.", "");
    md.push("| Issue | Lesson | kubescape | trivy | Notes |", "|---|---|---|---|---|");
    for (const r of COMPARE) md.push(`| ${mdx(r.i)} | ${r.l} | ${r.ks} | ${r.tv} | ${mdx(r.n).replace(/\\/g, "\\\\").replace(/\|/g, "\\|")} |`);
    md.push("", "Before you look at the table, write down which issues you expect each tool to miss. Then compare.", "");
  }
  if (L.matrix) md.push("## Severity matrix", "", "Click the cell that matches a finding's likelihood and impact.", "", "<SeverityMatrix />", "");
  if (L.builder) md.push("## Finding builder", "", "Start from the example, then write your own finding for a Goat issue. The preview is Markdown you can paste into a report.", "", "<FindingBuilder />", "");
  if (L.homework?.length) {
    md.push("## Homework", "", "Write your answer first, then open the model answer.", "");
    for (const h of L.homework) md.push("<details>", `<summary>${mdx(h.q)}</summary>`, "", mdx(h.a), "", "</details>", "");
  }
  writeFileSync(path.join(dir, "module.json"), JSON.stringify(meta, null, 2) + "\n");
  writeFileSync(path.join(dir, "lesson.mdx"), md.join("\n"));
  writeFileSync(
    path.join(dir, "terms.json"),
    JSON.stringify(L.keywords.map((k) => ({ term: k.t, group: k.g, definition: k.d, example: k.ex, inPractice: k.k })), null, 2) + "\n",
  );
  writeFileSync(
    path.join(dir, "quiz.json"),
    JSON.stringify(L.quiz.map((q) => ({ question: q.q, options: q.o, answer: q.a, explanation: q.w })), null, 2) + "\n",
  );
  writeFileSync(
    path.join(dir, "lab", "steps.json"),
    JSON.stringify(
      L.steps.filter((s) => s.cmd || s.see).map((s) => ({ title: s.h, ...(s.cmd ? { cmd: fixCmd(s.cmd) } : {}), see: fixSee(s.see), why: s.why })),
      null,
      2,
    ) + "\n",
  );
  console.log(`wrote ${slug}`);
}
