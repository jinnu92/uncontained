"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { importProgress, resetProgress, useHydrated, useModuleStatus, useProgress, type Status } from "@/lib/progress";
import { moduleProgress } from "@/lib/tracking";

type Mod = { slug: string; order: number; title: string; stepCount: number; hasQuiz: boolean; hasFlag: boolean };
export type ProgressTrack = { id: string; title: string; accent: "cyan" | "violet"; required: boolean; beta: boolean; modules: Mod[] };

const STATUS: Record<Status, { label: string; cls: string }> = {
  completed: { label: "Done", cls: "bg-ok/15 text-ok" },
  "in-progress": { label: "In progress", cls: "bg-amber-300/15 text-amber-200" },
  available: { label: "Not started", cls: "bg-white/[0.06] text-slate-300" },
  locked: { label: "Locked", cls: "bg-white/[0.04] text-muted" },
};

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function ProgressView({ tracks }: { tracks: ProgressTrack[] }) {
  const p = useProgress();
  const statusOf = useModuleStatus();
  const hydrated = useHydrated();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const all = tracks.flatMap((t) => t.modules);
  const certMods = tracks.filter((t) => t.required).flatMap((t) => t.modules);
  const certDone = certMods.filter((m) => p.completed[m.slug]).length;
  const certReady = hydrated && certMods.length > 0 && certDone === certMods.length;
  const overall = Math.round(all.reduce((a, m) => a + moduleProgress(p, m), 0) / Math.max(1, all.length));

  const exportFile = () => {
    const blob = new Blob([JSON.stringify({ app: "uncontained", version: 1, exportedAt: new Date().toISOString(), progress: p }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `uncontained-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg({ ok: true, text: "Progress saved to your Downloads folder." });
  };

  const importFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (f.size > 1_000_000) throw new Error("That file is too large to be a progress backup.");
      const data = JSON.parse(await f.text());
      if (!confirm("Replace the progress in this browser with the backup?")) return;
      const next = importProgress(data);
      const n = Object.keys(next.completed).length;
      setMsg({ ok: true, text: `Progress restored: ${n} module${n === 1 ? "" : "s"} done.` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof SyntaxError ? "That file isn't a progress backup (not valid JSON)." : (e as Error).message });
    } finally {
      if (file.current) file.current.value = "";
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <nav className="font-mono text-[11.5px] text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-white">Dashboard</Link>
        <span className="mx-1.5">/</span>
        <span>Progress</span>
      </nav>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Your progress</h1>
          <p className="mt-2 max-w-2xl text-[14.5px] text-slate-400">
            Saved in this browser only. Export a backup before you clear your browser data, switch browsers or reinstall.
          </p>
        </div>
        <div className="text-right">
          <div className="font-mono text-[34px] font-semibold leading-none text-white">{hydrated ? overall : 0}%</div>
          <div className="mt-1 font-mono text-[11px] text-muted">overall</div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" onClick={exportFile}>Export backup</button>
        <button type="button" className="btn btn-ghost" onClick={() => file.current?.click()}>Import backup</button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void importFile(e.target.files?.[0])} />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => confirm("Clear all progress, quiz scores and flags in this browser?") && (resetProgress(), setMsg({ ok: true, text: "Progress cleared." }))}
        >
          Reset
        </button>
      </div>
      <div className="glass mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
        <div>
          <div className="eyebrow">certificate of completion</div>
          <p className="mt-1 text-[14px] text-slate-300">
            {certReady
              ? "You finished every security module. Your self-paced certificate is ready."
              : `Finish all ${certMods.length} security modules to unlock your self-paced certificate (${certDone} done). Foundations is optional.`}
          </p>
        </div>
        <Link href="/certificate" className="btn btn-ghost">{certReady ? "Get your certificate" : "Preview what it unlocks"}</Link>
      </div>
      {msg && (
        <p role="status" className={`mt-3 text-[13px] ${msg.ok ? "text-ok" : "text-danger"}`}>{msg.text}</p>
      )}

      {tracks.map((t) => {
        const done = t.modules.filter((m) => p.completed[m.slug]).length;
        const pct = Math.round(t.modules.reduce((a, m) => a + moduleProgress(p, m), 0) / Math.max(1, t.modules.length));
        return (
          <section key={t.id} className="mt-10" aria-labelledby={`t-${t.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`t-${t.id}`} className="text-xl font-semibold text-white">
                {t.title}
                {!t.required && <span className="ml-2 align-middle font-mono text-[11px] font-normal text-muted">optional</span>}
                {t.beta && <span className="ml-2 align-middle rounded bg-amber-300/15 px-1.5 py-0.5 font-mono text-[10.5px] font-normal uppercase tracking-wider text-amber-200">beta · under review</span>}
              </h2>
              <span className="font-mono text-[12px] text-slate-400">{done}/{t.modules.length} modules done · {hydrated ? pct : 0}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div className={`h-full rounded-full ${t.accent === "cyan" ? "bg-cyan" : "bg-violet"}`} style={{ width: `${hydrated ? pct : 0}%` }} />
            </div>
            <div className="glass mt-4 overflow-x-auto rounded-xl">
              <table className="w-full min-w-[640px] text-left text-[13.5px]">
                <thead className="border-b border-white/[0.06] font-mono text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-medium">Module</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Lab</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Quiz (best)</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Solution</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Started</th>
                  </tr>
                </thead>
                <tbody>
                  {t.modules.map((m, i) => {
                    const st = hydrated ? statusOf(m.slug, t.modules[i - 1]?.slug ?? null) : "available";
                    const q = p.quiz[m.slug];
                    const steps = p.steps[m.slug]?.length ?? 0;
                    const lab = m.hasFlag
                      ? p.flags[m.slug] ? "⚑ flag captured" : m.stepCount ? `${steps}/${m.stepCount} steps` : "—"
                      : m.stepCount ? `${steps}/${m.stepCount} steps` : p.completed[m.slug] ? "done" : "—";
                    return (
                      <tr key={m.slug} className="border-b border-white/[0.04] last:border-0">
                        <td className="px-4 py-2.5">
                          <span className="mr-2 font-mono text-[11px] text-muted">{String(m.order).padStart(2, "0")}</span>
                          {st === "locked" ? (
                            <span className="text-slate-400">{m.title}</span>
                          ) : (
                            <Link href={`/modules/${m.slug}`} className="text-white underline-offset-4 hover:underline">{m.title}</Link>
                          )}
                        </td>
                        <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${STATUS[st].cls}`}>{STATUS[st].label}</span></td>
                        <td className="px-3 py-2.5 font-mono text-[12px] text-slate-300">{lab}</td>
                        <td className="px-3 py-2.5 font-mono text-[12px] text-slate-300">{q ? `${q.score}/${q.total}` : "—"}</td>
                        <td className="px-3 py-2.5 font-mono text-[12px] text-slate-400">{p.solutionViewed[m.slug] ? "viewed" : "—"}</td>
                        <td className="px-3 py-2.5 font-mono text-[12px] text-slate-400">{p.started[m.slug] ? fmtDate(p.started[m.slug]) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </main>
  );
}
