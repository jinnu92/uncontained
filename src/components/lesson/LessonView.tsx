"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { markComplete, markVisited, updateProgress, useHydrated, useModuleStatus, useProgress } from "@/lib/progress";
import type { Quiz as QuizData, Solution, Steps } from "@/lib/schema";
import Celebration from "./Celebration";
import LabPanel, { type LabInfo } from "./LabPanel";
import Quiz from "./Quiz";
import Inline from "@/components/Inline";
import { reportIssueUrl } from "@/lib/site";

type Ref = { slug: string; title: string } | null;
type Props = {
  slug: string;
  title: string;
  summary: string;
  objectives: string[];
  trackTitle: string;
  /** The module belongs to a track still under expert review. */
  beta: boolean;
  accent: "cyan" | "violet";
  order: number;
  difficulty: string;
  minutes: number;
  tags: string[];
  lab: LabInfo;
  quiz: QuizData;
  steps: Steps;
  solution: Solution;
  prev: Ref;
  next: Ref;
  lesson: ReactNode;
  terms: ReactNode;
  /** Answer key, revealed only once the module is completed. */
  hasDebrief: boolean;
  debrief: ReactNode | null;
};

export default function LessonView(p: Props) {
  const progress = useProgress();
  const statusOf = useModuleStatus();
  const hydrated = useHydrated();
  const status = statusOf(p.slug, p.prev?.slug ?? null);
  const done = status === "completed";
  const [left, setLeft] = useState(54);
  const [tab, setTab] = useState<"theory" | "lab">("theory");
  const [party, setParty] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const complete = useCallback(
    (viaFlag: boolean) => {
      const first = !progress.completed[p.slug];
      if (viaFlag) updateProgress((x) => ({ ...x, flags: { ...x.flags, [p.slug]: true } }));
      markComplete(p.slug);
      if (first || viaFlag) setParty(true);
    },
    [p.slug, progress.completed],
  );

  const startDrag = (e: React.PointerEvent) => {
    const el = wrap.current;
    if (!el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      setLeft(Math.min(72, Math.max(32, ((ev.clientX - r.left) / r.width) * 100)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const locked = hydrated && status === "locked";
  useEffect(() => {
    if (hydrated && !locked) markVisited(p.slug);
  }, [hydrated, locked, p.slug]);

  const accentText = p.accent === "cyan" ? "text-cyan" : "text-violet-300";

  if (locked) {
    return (
      <main className="mx-auto grid min-h-[70dvh] max-w-lg place-items-center px-5 text-center">
        <div className="glass rounded-2xl p-8">
          <div className="text-3xl">🔒</div>
          <h1 className="mt-3 text-xl font-bold text-white">{p.title}</h1>
          <p className="mt-2 text-[14px] text-slate-400">Finish <span className="text-white">{p.prev?.title}</span> first to unlock this module.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/" className="btn btn-ghost">Dashboard</Link>
            {p.prev && <Link href={`/modules/${p.prev.slug}`} className="btn btn-primary">Go to previous module</Link>}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1600px]">
      {/* mobile tab switcher */}
      <div className="sticky top-14 z-30 flex border-b border-white/[0.06] bg-ink/85 backdrop-blur lg:hidden" role="tablist">
        {(["theory", "lab"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-sm font-medium capitalize ${tab === t ? `${accentText} border-b-2 border-current` : "text-muted"}`}
          >
            {t === "theory" ? "Theory & quiz" : "Lab"}
          </button>
        ))}
      </div>

      <div ref={wrap} className="lg:flex lg:h-[calc(100dvh-3.5rem)]" style={{ ["--left" as string]: `${left}%` }}>
        {/* left: theory */}
        <section className={`${tab === "theory" ? "block" : "hidden"} min-w-0 lg:block lg:w-[var(--left)] lg:overflow-y-auto`} aria-label="Theory">
          <div className="mx-auto max-w-3xl px-5 py-8 lg:px-10">
            <nav className="font-mono text-[11.5px] text-muted" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-white">Dashboard</Link>
              <span className="mx-1.5">/</span>
              <span>{p.trackTitle}</span>
            </nav>
            <div className={`mt-5 font-mono text-[11.5px] tracking-widest ${accentText}`}>MODULE {String(p.order).padStart(2, "0")}</div>
            <h1 className="mt-1.5 text-3xl font-bold leading-tight tracking-tight text-white sm:text-[2.1rem]">{p.title}</h1>
            <p className="mt-3 text-[15.5px] leading-relaxed text-slate-400"><Inline text={p.summary} /></p>
            {p.beta && (
              <p className="mt-3 rounded-lg border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2 text-[13px] leading-relaxed text-amber-100/90">
                <span className="font-semibold">Beta · under review.</span> This track is new and hasn&apos;t had its expert
                review yet. If something looks wrong, please use “Report a problem” at the end of the page.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2 font-mono text-[11px]">
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-muted">{p.difficulty}</span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-muted">{p.minutes} min</span>
              {p.tags.map((t) => (
                <span key={t} className={`rounded-full border px-2 py-0.5 ${p.accent === "cyan" ? "border-cyan/25 text-cyan/90" : "border-violet/35 text-violet-200"}`}>{t}</span>
              ))}
            </div>

            {p.objectives.length > 0 && (
              <section aria-labelledby="objectives-h" className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <h2 id="objectives-h" className="eyebrow">By the end of this module you can</h2>
                <ul className="mt-2.5 space-y-1.5 text-[14.5px] leading-relaxed text-slate-300">
                  {p.objectives.map((o) => (
                    <li key={o} className="flex gap-2.5">
                      <span aria-hidden className={`mt-[0.6em] size-1.5 shrink-0 rounded-full ${p.accent === "cyan" ? "bg-cyan" : "bg-violet-300"}`} />
                      <span><Inline text={o} /></span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <article className="prose-lab mt-8">{p.lesson}</article>
            {p.hasDebrief &&
              (done && p.debrief ? (
                <section aria-labelledby="debrief-h" className="mt-12 rounded-xl border border-violet/30 bg-violet/[0.06] p-5">
                  <h2 id="debrief-h" className="text-[1.35rem] font-bold text-white">Debrief: the answer key</h2>
                  <p className="mt-1 text-[13.5px] text-slate-400">Compare it with your own findings. What did you miss, and why?</p>
                  <article className="prose-lab mt-4">{p.debrief}</article>
                </section>
              ) : (
                <p className="mt-12 rounded-xl border border-white/10 p-4 text-[13.5px] text-slate-400">
                  The debrief (answer key) unlocks when you submit this module&apos;s flag in the lab pane, in this browser.
                  Write your own findings first.
                </p>
              ))}
            {p.terms}
            {p.quiz.length > 0 && <Quiz slug={p.slug} quiz={p.quiz} onPassed={() => p.lab.verify === "none" && complete(false)} />}

            {p.next && (
              <p className="mt-12 text-[13.5px] text-slate-400">
                <span className="font-semibold text-slate-300">Up next:</span> {p.next.title}
                {!done && <span className="text-muted"> (unlocks when you finish this module)</span>}
              </p>
            )}
            <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-6">
              {p.prev ? <Link href={`/modules/${p.prev.slug}`} className="btn btn-ghost">← {p.prev.title}</Link> : <span />}
              <div className="flex items-center gap-3">
                {p.lab.verify === "none" && !done && (
                  <button className="btn btn-ghost" onClick={() => complete(false)}>Mark complete</button>
                )}
                {p.lab.verify !== "none" && !done && (
                  <button className="btn btn-ghost lg:hidden" onClick={() => setTab("lab")}>Go to the lab →</button>
                )}
                {p.next && done && <Link href={`/modules/${p.next.slug}`} className="btn btn-primary">{p.next.title} →</Link>}
              </div>
            </footer>
            <p className="mt-6 text-[12.5px] text-muted">
              Found a mistake or stuck on the lab?{" "}
              <a href={reportIssueUrl(p.slug, p.title)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-slate-200">
                Report a problem
              </a>{" "}
              (opens GitHub).
            </p>
          </div>
        </section>

        {/* drag handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panes"
          tabIndex={0}
          onPointerDown={startDrag}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setLeft((l) => Math.max(32, l - 3));
            if (e.key === "ArrowRight") setLeft((l) => Math.min(72, l + 3));
          }}
          className="group relative hidden w-2 shrink-0 cursor-col-resize lg:block"
        >
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/[0.08] transition group-hover:bg-cyan/60 group-focus-visible:bg-cyan" />
        </div>

        {/* right: lab */}
        <section className={`${tab === "lab" ? "block" : "hidden"} min-w-0 flex-1 lg:block lg:overflow-y-auto`} aria-label="Lab">
          <LabPanel slug={p.slug} lab={p.lab} steps={p.steps} solution={p.solution} done={done} onVerified={() => complete(p.lab.verify === "flag")} />
        </section>
      </div>

      <Celebration open={party} onClose={() => setParty(false)} title={p.title} next={p.next} />
    </main>
  );
}
