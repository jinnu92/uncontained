"use client";
import { useState } from "react";

const ROWS = ["High", "Medium", "Low"] as const;
const COLS = ["Low", "Medium", "High"] as const;
const SEV: Record<(typeof ROWS)[number], string[]> = {
  High: ["Medium", "High", "Critical"],
  Medium: ["Low", "Medium", "High"],
  Low: ["Low", "Low", "Medium"],
};
const TONE: Record<string, string> = {
  Critical: "bg-rose-700/80 hover:bg-rose-600",
  High: "bg-danger/70 hover:bg-danger/85",
  Medium: "bg-amber-500/60 hover:bg-amber-500/75",
  Low: "bg-sky-600/50 hover:bg-sky-600/65",
};

/** Likelihood × impact matrix: click a cell to see the rating it gives. */
export default function SeverityMatrix() {
  const [pick, setPick] = useState<string | null>(null);
  return (
    <div className="not-prose glass rounded-xl p-4">
      <div className="grid grid-cols-[88px_repeat(3,minmax(0,1fr))] gap-1.5 text-center text-[13px]">
        <div />
        {COLS.map((c) => (
          <div key={c} className="pb-1 font-mono text-[11px] text-muted">{c} impact</div>
        ))}
        {ROWS.map((r) => (
          <div key={r} className="contents">
            <div className="grid place-items-center font-mono text-[11px] text-muted">{r} likelihood</div>
            {SEV[r].map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPick(`${r} likelihood × ${COLS[i]} impact = ${s}`)}
                className={`rounded-lg py-3 font-semibold text-white transition ${TONE[s]}`}
              >
                {s}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-3 font-mono text-[12.5px] text-slate-300" role="status">{pick ?? "Click the cell that matches a finding."}</p>
    </div>
  );
}
