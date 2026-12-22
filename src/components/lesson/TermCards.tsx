import type { Terms } from "@/lib/schema";
import Inline from "@/components/Inline";

/** Keyword cards: definition, real-life example and what it means in practice. */
export default function TermCards({ terms }: { terms: Terms }) {
  if (!terms.length) return null;
  const groups = [...new Set(terms.map((t) => t.group))];
  return (
    <section aria-labelledby="terms-h" className="mt-12">
      <h2 id="terms-h" className="text-[1.35rem] font-bold text-white">Keywords</h2>
      <p className="mt-1 text-[13.5px] text-slate-400">Every term in this module: a plain definition, a real-life comparison and what it means in practice.</p>
      {groups.map((g) => (
        <div key={g} className="mt-5">
          {groups.length > 1 && <h3 className="eyebrow mb-2">{g}</h3>}
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(250px,100%),1fr))]">
            {terms
              .filter((t) => t.group === g)
              .map((t) => (
                <article key={t.term} id={`term-${t.term.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="glass rounded-xl p-3.5">
                  <h4 className="font-semibold text-cyan">{t.term}</h4>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-slate-200"><Inline text={t.definition} /></p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">
                    <span className="font-semibold text-violet-300">Real life: </span>
                    <Inline text={t.example} />
                  </p>
                  {t.inPractice && (
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-400">
                      <span className="font-semibold text-slate-200">In practice: </span>
                      <Inline text={t.inPractice} />
                    </p>
                  )}
                </article>
              ))}
          </div>
        </div>
      ))}
    </section>
  );
}
