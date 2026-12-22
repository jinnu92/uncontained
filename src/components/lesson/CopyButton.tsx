"use client";
import { useState } from "react";

export default function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`rounded-md border border-white/10 bg-ink/80 px-2 py-1 font-mono text-[11px] text-slate-300 transition hover:border-cyan/50 hover:text-cyan ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          /* clipboard blocked: the text is still selectable */
        }
      }}
    >
      {done ? "copied" : "copy"}
    </button>
  );
}
