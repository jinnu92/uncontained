"use client";
import Link from "next/link";
import Inline from "@/components/Inline";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import type { Status } from "@/lib/progress";

export type CardModule = {
  slug: string;
  order: number;
  title: string;
  summary: string;
  difficulty: string;
  minutes: number;
  hasFlag: boolean;
  labType: "mock-terminal" | "external";
  stepCount: number;
  hasQuiz: boolean;
};

type Props = {
  mod: CardModule;
  status: Status;
  accent: "cyan" | "violet";
  /** 0–100, from moduleProgress(). */
  pct: number;
  flagCaptured: boolean;
};

function Ring({ pct, color }: { pct: number; color: string }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r={r} stroke="rgb(255 255 255 / 0.08)" strokeWidth="3.5" fill="none" />
      <circle
        cx="22" cy="22" r={r} stroke={color} strokeWidth="3.5" fill="none" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 22 22)"
        style={{ transition: "stroke-dashoffset .6s ease" }}
      />
      <text x="22" y="26" textAnchor="middle" fontSize="11" fill="#e5e7eb" fontFamily="var(--font-mono)">{Math.round(pct)}</text>
    </svg>
  );
}

const DIFF: Record<string, string> = {
  Beginner: "text-ok border-ok/30",
  Intermediate: "text-amber-300 border-amber-300/30",
  Advanced: "text-danger border-danger/40",
};

export default function ModuleCard({ mod, status, accent, pct, flagCaptured }: Props) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [7, -7]), { stiffness: 220, damping: 18 });
  const ry = useSpring(useTransform(mx, [0, 1], [-9, 9]), { stiffness: 220, damping: 18 });
  const color = accent === "cyan" ? "#00f0ff" : "#8b5cf6";
  const locked = status === "locked";

  const body = (
    <motion.div
      onMouseMove={(e) => {
        if (reduce || locked) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onMouseLeave={() => { mx.set(0.5); my.set(0.5); }}
      style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, transformPerspective: 900 }}
      whileHover={locked || reduce ? undefined : { y: -4 }}
      className={`glass group relative flex h-full flex-col rounded-2xl p-5 transition-shadow ${
        locked ? "opacity-55" : accent === "cyan" ? "hover:glow-cyan" : "hover:glow-violet"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] tracking-widest" style={{ color }}>
            MODULE {String(mod.order).padStart(2, "0")}
          </div>
          <h3 className="mt-1.5 text-[17px] font-semibold leading-snug text-white">{mod.title}</h3>
        </div>
        {locked ? (
          <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/10 text-muted" aria-label="Locked">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          </span>
        ) : (
          <span className="shrink-0" role="img" aria-label={`${pct}% done`} title={`${pct}% done`}>
            <Ring pct={pct} color={status === "completed" ? "#34d399" : color} />
          </span>
        )}
      </div>
      <p className="mt-3 line-clamp-3 text-[13.5px] leading-relaxed text-slate-400"><Inline text={mod.summary} /></p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5 font-mono text-[11px]">
        <span className={`rounded-full border px-2 py-0.5 ${DIFF[mod.difficulty] ?? "text-muted border-white/10"}`}>{mod.difficulty}</span>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-muted">{mod.minutes} min</span>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-muted">{mod.labType === "external" ? "your cluster" : "terminal lab"}</span>
        {mod.hasFlag && (
          <span className={`ml-auto rounded-full border px-2 py-0.5 ${flagCaptured ? "border-ok/40 bg-ok/10 text-ok" : "border-white/10 text-muted"}`}>
            ⚑ {flagCaptured ? "captured" : "flag"}
          </span>
        )}
      </div>
      {status === "completed" && (
        <span className="absolute -top-2 left-5 rounded-full bg-ok px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">Done</span>
      )}
      {status === "in-progress" && (
        <span className="absolute -top-2 left-5 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">In progress</span>
      )}
    </motion.div>
  );

  return locked ? (
    <div aria-disabled title="Finish the previous module to unlock" className="h-full cursor-not-allowed">{body}</div>
  ) : (
    <Link href={`/modules/${mod.slug}`} className="block h-full rounded-2xl">{body}</Link>
  );
}
