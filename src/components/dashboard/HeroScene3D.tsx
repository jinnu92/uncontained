"use client";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState, useSyncExternalStore } from "react";
import { LAYERS, type LayerId } from "./layers";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false, loading: () => <SceneSkeleton /> });

function SceneSkeleton() {
  return <div className="grid h-full place-items-center font-mono text-xs text-muted">loading 3D model…</div>;
}

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noop = () => () => {};

/** Static fallback when WebGL is unavailable: the same layers as a stacked diagram. */
function Fallback({ active, onHover }: { active: LayerId | null; onHover: (id: LayerId | null) => void }) {
  const order: LayerId[] = ["net", "ns", "priv", "cgroups", "seccomp", "kernel", "host"];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" role="img" aria-label="Container security layers">
      {order.map((id, i) => {
        const l = LAYERS.find((x) => x.id === id)!;
        const y = 20 + i * 38;
        return (
          <g key={id} onMouseEnter={() => onHover(id)} onMouseLeave={() => onHover(null)} className="cursor-pointer">
            <rect x={40} y={y} width={320} height={30} rx={6} fill={l.color} fillOpacity={active === id ? 0.45 : 0.16} stroke={l.color} strokeOpacity={0.6} />
            <text x={56} y={y + 20} fill="#e5e7eb" fontSize={13} fontFamily="var(--font-mono)">{l.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function HeroScene3D() {
  const [active, setActive] = useState<LayerId | null>(null);
  const reduce = !!useReducedMotion();
  const gl = useSyncExternalStore(noop, hasWebGL, () => true);
  const info = LAYERS.find((l) => l.id === active);

  return (
    <div className="glass relative overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <span className="eyebrow">anatomy of a container host</span>
        <span className="font-mono text-[11px] text-muted">{gl ? "drag to orbit · hover a layer" : "WebGL off · static view"}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_210px]">
        <div className="relative h-[340px] md:h-[400px]">
          {gl ? <Scene3D active={active} onHover={setActive} reduceMotion={reduce} /> : <Fallback active={active} onHover={setActive} />}
          <AnimatePresence>
            {info && (
              <motion.div
                key={info.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.18 }}
                className="glass pointer-events-none absolute inset-x-3 bottom-3 rounded-xl p-3.5"
                role="status"
              >
                <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-white">
                  <span className="size-2.5 rounded-full" style={{ background: info.color, boxShadow: `0 0 12px ${info.color}` }} />
                  {info.name}
                </div>
                <p className="text-[13px] leading-relaxed text-slate-300">{info.text}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <ul className="flex flex-row flex-wrap gap-1.5 border-t border-white/[0.06] p-3 md:flex-col md:flex-nowrap md:border-l md:border-t-0" aria-label="Security layers">
          {LAYERS.slice().reverse().map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onMouseEnter={() => setActive(l.id)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(l.id)}
                onBlur={() => setActive(null)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition ${
                  active === l.id ? "bg-white/[0.07] text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: l.color }} />
                <span className={l.id === "priv" ? "font-mono" : ""}>{l.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
