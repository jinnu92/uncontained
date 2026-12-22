import type { References as Refs } from "@/lib/schema";

const LABEL: Record<Refs[number]["kind"], string> = {
  incident: "Incidents",
  standard: "Standards",
  tool: "Tools",
  guide: "Further reading",
};

/** Sources behind the lesson's claims, grouped by kind. Links open in a new tab without a referrer. */
export default function References({ refs }: { refs: Refs }) {
  if (!refs.length) return null;
  const kinds = (Object.keys(LABEL) as Refs[number]["kind"][]).filter((k) => refs.some((r) => r.kind === k));
  return (
    <section aria-labelledby="refs-h" className="mt-12">
      <h2 id="refs-h" className="text-[1.35rem] font-bold text-white">References</h2>
      <p className="mt-1 text-[13.5px] text-slate-400">Where the facts in this module come from.</p>
      {kinds.map((k) => (
        <div key={k} className="mt-4">
          <h3 className="eyebrow mb-2">{LABEL[k]}</h3>
          <ul className="space-y-2">
            {refs
              .filter((r) => r.kind === k)
              .map((r) => (
                <li key={r.url} className="text-[13.5px] leading-relaxed">
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-medium text-cyan underline decoration-cyan/30 underline-offset-4 hover:decoration-cyan">
                    {r.title}
                  </a>
                  <span className="text-slate-500">
                    {" "}· {r.publisher}
                    {r.year ? `, ${r.year}` : ""}
                  </span>
                  <span className="block text-[12.5px] text-slate-400">{r.supports}</span>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
