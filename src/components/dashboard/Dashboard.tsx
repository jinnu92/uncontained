"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { useState } from "react";
import { resetProgress, updateProgress, useModuleStatus, useProgress } from "@/lib/progress";
import { moduleProgress } from "@/lib/tracking";
import HeroScene3D from "./HeroScene3D";
import ModuleCard, { type CardModule } from "./ModuleCard";

export type DashTrack = { id: string; title: string; summary: string; accent: "cyan" | "violet"; required: boolean; beta: boolean; modules: CardModule[] };

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="glass rounded-xl px-4 py-3">
      <div className="eyebrow">{label}</div>
      <div className="mt-1 font-mono text-2xl font-semibold text-white">
        {value}
        {sub && <span className="ml-1 text-sm font-normal text-muted">{sub}</span>}
      </div>
    </div>
  );
}

export default function Dashboard({ tracks }: { tracks: DashTrack[] }) {
  const p = useProgress();
  const statusOf = useModuleStatus();
  const [tab, setTab] = useState(tracks[0]?.id);
  const all = tracks.flatMap((t) => t.modules);
  const done = all.filter((m) => p.completed[m.slug]).length;
  // Module quizzes only: review-quiz scores are kept separately and would skew the average.
  const quizzes = all.filter((m) => p.quiz[m.slug]).map((m) => p.quiz[m.slug]);
  const avg = quizzes.length ? Math.round((quizzes.reduce((a, q) => a + q.score / q.total, 0) / quizzes.length) * 100) : null;
  const flagMods = all.filter((m) => m.hasFlag);
  const flags = flagMods.filter((m) => p.flags[m.slug]).length;
  const track = tracks.find((t) => t.id === tab) ?? tracks[0];
  // "Continue": the module opened last if it isn't finished, else the first unfinished module.
  const lastMod = p.last ? all.find((m) => m.slug === p.last!.slug && !p.completed[m.slug]) : undefined;
  const nextMod = lastMod ?? all.find((m) => !p.completed[m.slug]);
  const certMods = tracks.filter((t) => t.required).flatMap((t) => t.modules);
  const certReady = certMods.length > 0 && certMods.every((m) => p.completed[m.slug]);
  const trackPct = (t: DashTrack) => Math.round(t.modules.reduce((a, m) => a + moduleProgress(p, m), 0) / Math.max(1, t.modules.length));

  return (
    <main className="mx-auto max-w-[1440px] px-5 pb-24">
      <section className="grid grid-cols-1 items-center gap-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:pt-16">
        <div className="min-w-0">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="eyebrow">
            self-paced · hands-on training
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="mt-3 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl"
          >
            Break containers.
            <br />
            <span className="bg-gradient-to-r from-cyan to-violet bg-clip-text text-transparent">Then make them unbreakable.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-slate-400">
            Each module pairs a short lesson with a practice lab: find the weakness, capture the flag, apply the fix.
            Everything runs on your laptop, nothing leaves it.
          </motion.p>
          <div className="mt-7 grid grid-cols-3 gap-3">
            <Stat label="modules" value={String(done)} sub={`/ ${all.length}`} />
            <Stat label="avg quiz" value={avg === null ? "—" : `${avg}%`} />
            <Stat label="flags" value={String(flags)} sub={`/ ${flagMods.length}`} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {done > 0 || Object.keys(p.started).length > 0 ? (
              nextMod ? (
                <Link href={`/modules/${nextMod.slug}`} className="btn btn-primary">Continue: {nextMod.title} →</Link>
              ) : (
                <Link href="/certificate" className="btn btn-primary">Get your certificate →</Link>
              )
            ) : (
              <a href="#modules" className="btn btn-primary">Start learning →</a>
            )}
            {certReady && nextMod && <Link href="/certificate" className="btn btn-primary">Get your certificate →</Link>}
            <Link href="/progress" className="btn btn-ghost">Your progress</Link>
          </div>
        </div>
        <motion.div className="min-w-0" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15, duration: 0.6 }}>
          <HeroScene3D />
        </motion.div>
      </section>

      <section id="modules" className="scroll-mt-20 pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div role="tablist" aria-label="Tracks" className="glass inline-flex rounded-xl p-1">
            {tracks.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={t.id === track.id}
                onClick={() => setTab(t.id)}
                className={`relative rounded-lg px-4 py-2 text-sm font-medium transition ${t.id === track.id ? "text-white" : "text-muted hover:text-slate-200"}`}
              >
                {t.id === track.id && (
                  <motion.span layoutId="tab-pill" className={`absolute inset-0 rounded-lg ${t.accent === "cyan" ? "bg-cyan/12 glow-cyan" : "bg-violet/15 glow-violet"}`} />
                )}
                <span className="relative">{t.title}</span>
                {!t.required && <span className="relative ml-1.5 text-[11px] text-muted">(optional)</span>}
                {t.beta && <span className="relative ml-1.5 rounded bg-amber-300/15 px-1 py-px font-mono text-[10px] uppercase tracking-wider text-amber-200">beta</span>}
                <span className="relative ml-2 font-mono text-[11px] text-muted">
                  {t.modules.filter((m) => p.completed[m.slug]).length}/{t.modules.length}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4 text-[13px] text-muted">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={p.unlockAll}
                onChange={(e) => updateProgress((x) => ({ ...x, unlockAll: e.target.checked }))}
                className="size-4 accent-cyan"
              />
              Unlock all (instructors)
            </label>
            <button
              type="button"
              className="underline-offset-4 hover:text-slate-200 hover:underline"
              onClick={() => confirm("Clear all progress, quiz scores and flags in this browser?") && resetProgress()}
            >
              Reset progress
            </button>
          </div>
        </div>
        <div className="mt-4 flex max-w-3xl items-center gap-3" aria-label={`${track.title}: ${trackPct(track)}% done`}>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
            <div className={`h-full rounded-full ${track.accent === "cyan" ? "bg-cyan" : "bg-violet"}`} style={{ width: `${trackPct(track)}%`, transition: "width .6s ease" }} />
          </div>
          <span className="font-mono text-[12px] text-slate-400">{trackPct(track)}%</span>
        </div>
        <p className="mt-3 max-w-3xl text-[14px] text-slate-400">{track.summary}</p>
        {track.beta && (
          <p className="mt-2 max-w-3xl text-[13px] text-amber-200/90">
            Beta · under review: these modules are new and still waiting for an expert review. Spot a mistake? Use “Report a problem” on any module.
          </p>
        )}
        <p className="mt-2 text-[13.5px]">
          <Link href={`/review/${track.id}`} className="text-cyan underline-offset-4 hover:underline">
            Review quiz for this track →
          </Link>{" "}
          <span className="text-muted">10 random questions from all its modules</span>
        </p>

        <motion.div
          key={track.id}
          initial="hide"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          className="mt-6 grid gap-5 [perspective:1200px] sm:grid-cols-2 xl:grid-cols-3"
        >
          {track.modules.map((m, i) => (
            <motion.div key={m.slug} variants={{ hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
              <ModuleCard
                mod={m}
                accent={track.accent}
                status={statusOf(m.slug, track.modules[i - 1]?.slug ?? null)}
                pct={moduleProgress(p, m)}
                flagCaptured={!!p.flags[m.slug]}
              />
            </motion.div>
          ))}
        </motion.div>
      </section>
    </main>
  );
}
