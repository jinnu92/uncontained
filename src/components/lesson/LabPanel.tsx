"use client";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Solution, Steps } from "@/lib/schema";
import SolutionPanel from "./SolutionPanel";
import CopyButton from "./CopyButton";
import { toggleStep, useProgress } from "@/lib/progress";
import Inline from "@/components/Inline";

const Terminal = dynamic(() => import("./Terminal"), { ssr: false });

export type LabInfo = {
  type: "mock-terminal" | "external";
  brief: string;
  verify: "flag" | "fix" | "none";
  flagHint?: string;
  isolation: "standard" | "sandboxed";
};

type Props = { slug: string; lab: LabInfo; steps: Steps; solution: Solution; done: boolean; onVerified: () => void };

async function post<T>(slug: string, action: string, body: object): Promise<T> {
  const r = await fetch(`/api/labs/${slug}/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? `Request failed (${r.status})`);
  return data as T;
}

type Session = { sessionId: string; prompt: string; boot: string[]; mode: string };

function MockLab({ slug, onSession }: { slug: string; onSession: (id: string | null) => void }) {
  const [s, setS] = useState<Session | null>(null);
  const [state, setState] = useState<"idle" | "booting" | "error">("idle");
  const [err, setErr] = useState("");

  const launch = async () => {
    setState("booting");
    try {
      const res = await post<Session>(slug, "launch", {});
      setS(res);
      onSession(res.sessionId);
      setState("idle");
    } catch (e) {
      setErr((e as Error).message);
      setState("error");
    }
  };
  const stop = async () => {
    if (s) await post(slug, "stop", { sessionId: s.sessionId }).catch(() => {});
    setS(null);
    onSession(null);
  };
  const onCommand = useCallback(
    (command: string) => post<{ output: string; clear?: boolean }>(slug, "exec", { sessionId: s!.sessionId, command }),
    [slug, s],
  );

  return (
    <div className="glass flex h-[clamp(340px,52vh,560px)] shrink-0 flex-col overflow-hidden rounded-xl">
      <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-danger/70" />
          <span className="size-2.5 rounded-full bg-amber-300/70" />
          <span className="size-2.5 rounded-full bg-ok/70" />
        </span>
        <span className="ml-2 font-mono text-[11.5px] text-muted">{s ? `lab · ${s.sessionId.slice(0, 8)}` : "lab · not running"}</span>
        {s && (
          <span className="ml-auto flex items-center gap-2">
            <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 font-mono text-[10.5px] text-amber-200">mock</span>
            <button className="font-mono text-[11.5px] text-muted hover:text-danger" onClick={stop}>stop</button>
          </span>
        )}
      </div>
      <div className="relative flex-1 bg-[#05080f]/80">
        {s ? (
          <Terminal prompt={s.prompt} boot={s.boot} onCommand={onCommand} />
        ) : (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={launch}
                disabled={state === "booting"}
                className="btn btn-primary px-6 py-3 text-[15px]"
              >
                {state === "booting" ? "Starting lab…" : "▶ Launch Lab"}
              </motion.button>
              <p className="mt-3 max-w-xs font-mono text-[11.5px] leading-relaxed text-muted">
                Starts a practice target. Mock mode: commands are answered from the module&apos;s lab script, no container runs.
              </p>
              {state === "error" && <p className="mt-2 text-[13px] text-danger">{err}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ExternalLab({ slug, steps }: { slug: string; steps: Steps }) {
  const ticked = new Set(useProgress().steps[slug] ?? []);
  const doneCount = steps.filter((_, i) => ticked.has(i)).length;
  const gate = 'export KUBECONFIG="$PWD/.lab/kubeconfig-local"\nkubectl config current-context   # must print kind-seclab';
  return (
    <div className="space-y-3">
      <div className="glass rounded-xl p-4">
        <div className="eyebrow">your practice cluster</div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-300">
          Run <code className="font-mono text-cyan">./setup.sh</code> once from the project folder: it creates the local kind cluster and installs
          Kubernetes Goat. Then, in every terminal you use for this module:
        </p>
        <div className="relative mt-3">
          <pre className="code pr-16 text-slate-200">{gate}</pre>
          <CopyButton text={gate} className="absolute right-2 top-2" />
        </div>
        <p className="mt-2 text-[12.5px] text-amber-200/90">If the context is not kind-seclab, stop. Never point these commands at a real cluster.</p>
      </div>
      <div className="glass sticky top-0 z-10 rounded-xl px-4 py-3" aria-live="polite">
        <div className="flex items-center justify-between font-mono text-[12px]">
          <span className="eyebrow">your progress</span>
          <span className="text-slate-300">{doneCount} of {steps.length} steps done</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <div className="h-full rounded-full bg-violet" style={{ width: `${steps.length ? (doneCount / steps.length) * 100 : 0}%`, transition: "width .4s ease" }} />
        </div>
        <p className="mt-1.5 text-[11.5px] text-muted">Tick each step when you have run it. Saved in this browser.</p>
      </div>
      <ol className="space-y-3">
        {steps.map((st, i) => (
          <li key={i} className={`glass rounded-xl p-4 transition ${ticked.has(i) ? "opacity-70" : ""}`}>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={ticked.has(i)}
                onChange={() => toggleStep(slug, i)}
                aria-label={`Step ${i + 1} done`}
                className="mt-0.5 size-5 shrink-0 cursor-pointer accent-violet"
              />
              <div className="min-w-0 flex-1">
                <h4 className="text-[14.5px] font-semibold text-white">
                  <span className="mr-1.5 font-mono text-[12px] text-violet-300">{i + 1}.</span>
                  <Inline text={st.title} />
                </h4>
                {st.cmd && (
                  <div className="relative mt-2">
                    <pre className="code whitespace-pre-wrap break-all pr-14 text-slate-200">{st.cmd}</pre>
                    <CopyButton text={st.cmd} className="absolute right-2 top-2" />
                  </div>
                )}
                {st.see && <p className="mt-2 text-[13px] text-slate-300"><span className="font-semibold text-ok">You should see: </span><Inline text={st.see} /></p>}
                {st.why && <p className="mt-1 text-[13px] text-slate-400"><span className="font-semibold text-violet-300">Why it matters: </span><Inline text={st.why} /></p>}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function LabPanel({ slug, lab, steps, solution, done, onVerified }: Props) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [flag, setFlag] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const verify = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await post<{ ok: boolean; message: string }>(slug, "verify", { sessionId, flag: lab.verify === "flag" ? flag : null });
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) {
        onVerified();
        router.refresh(); // fetch the debrief, if this module has one
      }
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-5">
      <div className="glass rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow">practical lab</span>
          {lab.isolation === "sandboxed" && (
            <span className="rounded-full border border-danger/40 bg-danger/10 px-2 py-0.5 font-mono text-[10.5px] text-rose-200" title={lab.type === "mock-terminal" ? "Simulated here, so it is safe. A real version of this lab must run in a sandboxed runtime or a dedicated VM." : "Real runs need a sandboxed runtime or a dedicated VM"}>
              {lab.type === "mock-terminal" ? "escape lab" : "escape lab · sandbox required"}
            </span>
          )}
          {done && <span className="ml-auto rounded-full bg-ok/15 px-2 py-0.5 font-mono text-[10.5px] text-ok">completed</span>}
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-slate-300"><Inline text={lab.brief} /></p>
        {lab.type === "mock-terminal" && (
          <p className="mt-3 border-t border-white/10 pt-3 text-[12.5px] leading-relaxed text-slate-400">
            <span className="font-semibold text-slate-300">Simulated terminal:</span> no real containers run. It
            recognises the commands this lab is built around, so a valid command may not be recognised. If you get
            stuck, type <code className="font-mono text-cyan-300">hint</code>. Its output is realistic but illustrative: versions,
            IDs and log lines are examples, not exact.
          </p>
        )}
      </div>

      {lab.type === "mock-terminal" ? <MockLab slug={slug} onSession={setSessionId} /> : <ExternalLab slug={slug} steps={steps} />}

      {lab.verify !== "none" && (
        <form
          className="glass rounded-xl p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void verify();
          }}
        >
          <label htmlFor="flag" className="eyebrow">{lab.verify === "flag" ? "submit flag" : "verify your fix"}</label>
          <div className="mt-2 flex gap-2">
            {lab.verify === "flag" && (
              <input
                id="flag"
                value={flag}
                onChange={(e) => setFlag(e.target.value)}
                maxLength={256}
                autoComplete="off"
                spellCheck={false}
                placeholder={lab.flagHint ?? "paste the value you found"}
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-ink/80 px-3 py-2 font-mono text-[13px] text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan/60"
              />
            )}
            <button className="btn btn-primary shrink-0" disabled={busy || (lab.verify === "flag" && !flag.trim())}>
              {busy ? "Checking…" : lab.verify === "flag" ? "Submit" : "Verify fix"}
            </button>
          </div>
          <AnimatePresence>
            {msg && (
              <motion.p
                initial={{ opacity: 0, x: msg.ok ? 0 : -6 }}
                animate={{ opacity: 1, x: msg.ok ? 0 : [0, -6, 6, -3, 0] }}
                exit={{ opacity: 0 }}
                className={`mt-2 text-[13px] ${msg.ok ? "text-ok" : "text-danger"}`}
                role="status"
              >
                {msg.text}
              </motion.p>
            )}
          </AnimatePresence>
        </form>
      )}
      <SolutionPanel slug={slug} solution={solution} mock={lab.type === "mock-terminal"} />
    </div>
  );
}
