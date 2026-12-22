"use client";

/** Shown when content fails to load, for example an invalid module.json. Run `npm run validate` for details. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-20">
      <div className="glass rounded-2xl border-danger/30 p-6">
        <p className="font-mono text-[12px] uppercase tracking-widest text-danger">something broke</p>
        <h1 className="mt-2 text-xl font-bold text-white">This page could not be loaded</h1>
        <pre className="code mt-4 whitespace-pre-wrap text-slate-300">{error.message || "Unknown error"}</pre>
        <p className="mt-3 text-[13.5px] text-slate-400">
          If you just edited files under <code className="font-mono text-cyan">content/</code>, run <code className="font-mono text-cyan">npm run validate</code> to see exactly what is wrong.
        </p>
        <button className="btn btn-ghost mt-5" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
