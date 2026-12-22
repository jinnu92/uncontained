import type { ReactNode } from "react";

const CALLOUT = {
  note: { label: "Note", cls: "border-cyan/30 bg-cyan/[0.05]", dot: "bg-cyan" },
  tip: { label: "Real life", cls: "border-violet/35 bg-violet/[0.07]", dot: "bg-violet" },
  warn: { label: "Careful", cls: "border-amber-300/35 bg-amber-300/[0.06]", dot: "bg-amber-300" },
  incident: { label: "Real incident", cls: "border-danger/40 bg-danger/[0.07]", dot: "bg-danger" },
} as const;

/** <Callout type="incident" title="…">text</Callout> */
export function Callout({ type = "note", title, children }: { type?: keyof typeof CALLOUT; title?: string; children: ReactNode }) {
  const c = CALLOUT[type] ?? CALLOUT.note;
  return (
    <aside className={`not-prose rounded-xl border px-4 py-3.5 ${c.cls}`}>
      <div className="mb-1.5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-slate-300">
        <span className={`size-1.5 rounded-full ${c.dot}`} />
        {c.label}
        {title && <span className="normal-case tracking-normal text-white">· {title}</span>}
      </div>
      <div className="text-[14.5px] leading-relaxed text-slate-300 [&>p+p]:mt-2">{children}</div>
    </aside>
  );
}

/**
 * <Compare> with two fenced code blocks inside: the first is shown as vulnerable, the second as hardened.
 * Give each block a title, for example ```dockerfile title="Dockerfile"
 */
export function Compare({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-3 xl:grid-cols-2 [&>*]:min-w-0 [&>*:nth-child(1)]:before:text-danger [&>*:nth-child(1)]:before:content-['✕_vulnerable'] [&>*:nth-child(2)]:before:text-ok [&>*:nth-child(2)]:before:content-['✓_hardened'] [&>*]:before:mb-1.5 [&>*]:before:block [&>*]:before:font-mono [&>*]:before:text-[11px] [&>*]:before:uppercase [&>*]:before:tracking-widest">
      {children}
    </div>
  );
}
