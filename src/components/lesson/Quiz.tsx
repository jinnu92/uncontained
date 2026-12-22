"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import type { Quiz as QuizData } from "@/lib/schema";
import { updateProgress, useProgress } from "@/lib/progress";
import Inline from "@/components/Inline";

export const PASS = 0.7;

export default function Quiz({ slug, quiz, onPassed }: { slug: string; quiz: QuizData; onPassed: () => void }) {
  const saved = useProgress().quiz[slug];
  const [picked, setPicked] = useState<(number | null)[]>(() => quiz.map(() => null));
  const answered = picked.filter((p) => p !== null).length;
  const score = picked.reduce<number>((a, p, i) => a + (p === quiz[i].answer ? 1 : 0), 0);

  const choose = (qi: number, oi: number) => {
    if (picked[qi] !== null) return;
    const next = picked.slice();
    next[qi] = oi;
    setPicked(next);
    if (next.every((p) => p !== null)) {
      const s = next.reduce<number>((a, p, i) => a + (p === quiz[i].answer ? 1 : 0), 0);
      updateProgress((pr) => {
        const prev = pr.quiz[slug];
        const best = !prev || s / quiz.length > prev.score / prev.total ? { score: s, total: quiz.length } : prev;
        return { ...pr, quiz: { ...pr.quiz, [slug]: best } };
      });
      if (s / quiz.length >= PASS) onPassed();
    }
  };

  return (
    <section aria-labelledby="quiz-h" className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="quiz-h" className="text-[1.35rem] font-bold text-white">Knowledge check</h2>
        <span className="font-mono text-[12px] text-muted">
          {answered}/{quiz.length} answered{saved ? ` · best ${saved.score}/${saved.total}` : ""}
        </span>
      </div>
      <ol className="mt-4 space-y-4">
        {quiz.map((q, qi) => {
          const p = picked[qi];
          return (
            <li key={qi} className="glass rounded-xl p-4">
              <p className="text-[15px] font-medium text-white">
                <span className="mr-2 font-mono text-cyan">{String(qi + 1).padStart(2, "0")}</span>
                <Inline text={q.question} />
              </p>
              <div className="mt-3 grid gap-2">
                {q.options.map((o, oi) => {
                  const state = p === null ? "idle" : oi === q.answer ? "right" : oi === p ? "wrong" : "dim";
                  return (
                    <motion.button
                      key={oi}
                      type="button"
                      disabled={p !== null}
                      onClick={() => choose(qi, oi)}
                      animate={state === "wrong" ? { x: [0, -5, 5, -2, 0] } : {}}
                      className={`rounded-lg border px-3.5 py-2.5 text-left text-[14px] transition ${
                        state === "idle"
                          ? "border-white/10 text-slate-300 hover:border-cyan/50 hover:bg-cyan/[0.05]"
                          : state === "right"
                            ? "border-ok/50 bg-ok/10 text-white"
                            : state === "wrong"
                              ? "border-danger/50 bg-danger/10 text-white"
                              : "border-white/5 text-slate-500"
                      }`}
                    >
                      <Inline text={o} />
                    </motion.button>
                  );
                })}
              </div>
              {p !== null && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-[13.5px] leading-relaxed text-slate-300">
                  <span className={`font-semibold ${p === q.answer ? "text-ok" : "text-danger"}`}>{p === q.answer ? "Correct. " : "Not quite. "}</span>
                  <Inline text={q.explanation} />
                </motion.p>
              )}
            </li>
          );
        })}
      </ol>
      {answered === quiz.length && (
        <div className="mt-4 flex items-center gap-3">
          <p className={`font-mono text-[13px] ${score / quiz.length >= PASS ? "text-ok" : "text-amber-200"}`}>
            Score {score}/{quiz.length}
            {score / quiz.length >= PASS ? " · passed" : ` · ${Math.ceil(PASS * quiz.length)} needed to pass`}
          </p>
          <button type="button" className="btn btn-ghost !py-1 text-[12.5px]" onClick={() => setPicked(quiz.map(() => null))}>
            Try again
          </button>
        </div>
      )}
    </section>
  );
}
