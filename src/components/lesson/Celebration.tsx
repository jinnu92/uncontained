"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";

type Props = { open: boolean; onClose: () => void; title: string; next: { slug: string; title: string } | null };

/** Particle burst + "next module unlocked" card. */
export default function Celebration({ open, onClose, title, next }: Props) {
  const bits = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2 + (i % 3) * 0.2;
        const d = 140 + (i % 5) * 38;
        return { x: Math.cos(a) * d, y: Math.sin(a) * d, c: i % 3 === 0 ? "#8b5cf6" : i % 3 === 1 ? "#00f0ff" : "#34d399", s: 5 + (i % 4) * 2 };
      }),
    [],
  );
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/70 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Lab complete"
        >
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            {bits.map((b, i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 rounded-full"
                style={{ width: b.s, height: b.s, background: b.c, boxShadow: `0 0 10px ${b.c}` }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: b.x, y: b.y, opacity: 0, scale: 0.4 }}
                transition={{ duration: 1.1, ease: "easeOut", delay: 0.05 }}
              />
            ))}
            <motion.div
              initial={{ scale: 0.85, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="glass glow-cyan relative w-[min(420px,90vw)] rounded-2xl p-7 text-center"
            >
              <div className="mx-auto grid size-14 place-items-center rounded-full bg-ok/15 text-2xl text-ok">⚑</div>
              <h2 className="mt-4 text-xl font-bold text-white">Lab complete</h2>
              <p className="mt-1.5 text-[14px] text-slate-400">{title}</p>
              {next ? (
                <>
                  <p className="mt-5 font-mono text-[11px] uppercase tracking-widest text-cyan">next module unlocked</p>
                  <p className="mt-1 font-semibold text-white">{next.title}</p>
                  <div className="mt-6 flex justify-center gap-3">
                    <button className="btn btn-ghost" onClick={onClose}>Stay here</button>
                    <Link href={`/modules/${next.slug}`} className="btn btn-primary">Continue →</Link>
                  </div>
                </>
              ) : (
                <div className="mt-6 flex justify-center gap-3">
                  <button className="btn btn-ghost" onClick={onClose}>Close</button>
                  <Link href="/" className="btn btn-primary">Back to dashboard</Link>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
