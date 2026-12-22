"use client";
import type { Solution } from "@/lib/schema";
import CopyButton from "./CopyButton";
import { markSolutionViewed } from "@/lib/progress";
import Inline from "@/components/Inline";

/** Opt-in full walkthrough, collapsed by default so it never spoils the lab by accident. */
export default function SolutionPanel({ slug, solution, mock }: { slug: string; solution: Solution; mock: boolean }) {
  if (!solution.length) return null;
  return (
    <details className="glass group rounded-xl p-4" onToggle={(e) => e.currentTarget.open && markSolutionViewed(slug)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-medium text-slate-200 [&::-webkit-details-marker]:hidden">
        <span>
          Stuck? Show the solution
          <span className="ml-2 font-normal text-muted">({solution.length} steps)</span>
        </span>
        <span aria-hidden className="font-mono text-[12px] text-muted transition group-open:rotate-90">▶</span>
      </summary>
      <p className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] p-3 text-[12.5px] leading-relaxed text-amber-100/90">
        You learn most by struggling a little first.{" "}
        {mock ? <>Try typing <code className="font-mono text-cyan">hint</code> in the terminal before reading on.</> : <>Re-read the step you are on before reading on.</>}{" "}
        Run each command yourself rather than only reading it.
      </p>
      <ol className="mt-3 space-y-3">
        {solution.map((st, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full border border-white/15 font-mono text-[11px] text-slate-300">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <h4 className="text-[14px] font-semibold text-white"><Inline text={st.title} /></h4>
              {st.cmd && (
                <div className="relative mt-2">
                  <pre className="code whitespace-pre-wrap break-all pr-14 text-slate-200">{st.cmd}</pre>
                  <CopyButton text={st.cmd} className="absolute right-2 top-2" />
                </div>
              )}
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400"><Inline text={st.explain} /></p>
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
