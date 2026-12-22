"use client";
import { useState } from "react";

const FIELDS = [
  { k: "title", label: "Title", rows: 1 },
  { k: "severity", label: "Severity", rows: 0 },
  { k: "affected", label: "Affected resources", rows: 1 },
  { k: "description", label: "Description", rows: 3 },
  { k: "evidence", label: "Evidence (commands and trimmed output; mask secrets)", rows: 5 },
  { k: "impact", label: "Impact", rows: 3 },
  { k: "fix", label: "Recommendation", rows: 3 },
] as const;
type Key = (typeof FIELDS)[number]["k"];

const EXAMPLE: Record<Key, string> = {
  title: "Privileged pod with host filesystem mounted (system-monitor)",
  severity: "Critical",
  affected: "default/Deployment system-monitor-deployment",
  description:
    "The pod runs privileged, shares the node's process and IPC namespaces (hostPID, hostIPC) and mounts the node's root filesystem at /host-system.",
  evidence:
    "$ kubectl exec deploy/system-monitor-deployment -- sh -c 'ps -e | grep kubelet; ls /host-system'\n  722 ?  00:41:58 kubelet\nbin  boot  dev  etc  home  ...",
  impact:
    "Anyone who gets code execution in this pod becomes root on the node, can read the kubelet and admin credentials there, and from there control the whole cluster.",
  fix: "Remove privileged, hostPID, hostIPC and the hostPath mount. Enforce Pod Security 'baseline' (or 'restricted') on the namespace so this cannot return.",
};

function toMarkdown(v: Record<Key, string>) {
  return [
    `### ${v.title || "Untitled finding"}`,
    "",
    `**Severity:** ${v.severity}`,
    `**Affected:** ${v.affected}`,
    "",
    "**Description**",
    v.description,
    "",
    "**Evidence**",
    "```",
    v.evidence,
    "```",
    "",
    "**Impact**",
    v.impact,
    "",
    "**Recommendation**",
    v.fix,
  ].join("\n");
}

/** Fill in the fields; the preview is Markdown ready to paste into a report. */
export default function FindingBuilder() {
  const [v, setV] = useState<Record<Key, string>>(EXAMPLE);
  const [copied, setCopied] = useState(false);
  const md = toMarkdown(v);
  const field = "w-full rounded-lg border border-white/10 bg-ink/70 px-3 py-2 text-[13.5px] text-slate-100 outline-none focus:border-cyan/60";

  return (
    <div className="not-prose glass grid gap-5 rounded-xl p-4 xl:grid-cols-2">
      <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map((f) => (
          <label key={f.k} className="block">
            <span className="mb-1 block text-[12px] font-medium text-slate-400">{f.label}</span>
            {f.rows === 0 ? (
              <select className={field} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}>
                {["Critical", "High", "Medium", "Low", "Informational"].map((s) => <option key={s}>{s}</option>)}
              </select>
            ) : f.rows === 1 ? (
              <input className={field} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />
            ) : (
              <textarea className={`${field} font-mono`} rows={f.rows} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />
            )}
          </label>
        ))}
        <button type="button" className="btn btn-ghost" onClick={() => setV(Object.fromEntries(FIELDS.map((f) => [f.k, f.k === "severity" ? "High" : ""])) as Record<Key, string>)}>
          Start blank
        </button>
      </form>
      <div className="min-w-0">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[12px] font-medium text-slate-400">Preview (Markdown)</span>
          <button
            type="button"
            className="btn btn-primary !py-1.5 text-[12.5px]"
            onClick={async () => {
              await navigator.clipboard.writeText(md);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy Markdown"}
          </button>
        </div>
        <pre className="code max-h-[560px] whitespace-pre-wrap text-slate-300">{md}</pre>
      </div>
    </div>
  );
}
