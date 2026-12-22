"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useHydrated, useProgress } from "@/lib/progress";
import { REPO_URL } from "@/lib/site";

export type CertModule = { slug: string; title: string; track: string; hasFlag: boolean; minutes: number };
type Track = { id: string; title: string; required: boolean; accent: "cyan" | "violet" };
type Theme = "light" | "dark";
type Saved = { name: string; theme: Theme; id: string; issuedAt: number };

const KEY = "csl-certificate-v1";
const EVENT = "csl-certificate";
let raw: string | null = null;
let cache: Saved | null = null;

function readSaved(): Saved | null {
  const r = window.localStorage.getItem(KEY);
  if (r === raw) return cache;
  raw = r;
  try {
    const v = r ? JSON.parse(r) : null;
    cache =
      v && typeof v.id === "string" && /^CSL-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(v.id) && typeof v.issuedAt === "number"
        ? { name: typeof v.name === "string" ? v.name.slice(0, 60) : "", theme: v.theme === "dark" ? "dark" : "light", id: v.id, issuedAt: v.issuedAt }
        : null;
  } catch {
    cache = null;
  }
  return cache;
}
function save(s: Saved) {
  window.localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
/** A random, readable id (no 0/O or 1/I). Shown on the certificate; it is not checked anywhere. */
function newId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(8));
  const s = [...b].map((x) => abc[x % abc.length]).join("");
  return `CSL-${s.slice(0, 4)}-${s.slice(4)}`;
}

const W = 1123;
const H = 794;

export default function CertificateView({ tracks: allTracks, modules: allModules }: { tracks: Track[]; modules: CertModule[] }) {
  const p = useProgress();
  const hydrated = useHydrated();
  const saved = useSyncExternalStore(subscribe, readSaved, () => null);
  // Required tracks unlock the certificate. An optional track (Foundations) is added to it once complete.
  const requiredIds = new Set(allTracks.filter((t) => t.required).map((t) => t.id));
  const required = allModules.filter((m) => requiredIds.has(m.track));
  const optionalDone = allTracks.filter(
    (t) => !t.required && allModules.some((m) => m.track === t.id) && allModules.filter((m) => m.track === t.id).every((m) => p.completed[m.slug]),
  );
  const shownIds = new Set([...requiredIds, ...optionalDone.map((t) => t.id)]);
  const tracks = allTracks.filter((t) => shownIds.has(t.id));
  const modules = allModules.filter((m) => shownIds.has(m.track));
  const done = required.filter((m) => p.completed[m.slug]).length;
  const unlocked = hydrated && required.length > 0 && done === required.length;

  // Issue once, the first time the learner opens the page with everything complete.
  useEffect(() => {
    if (unlocked && !readSaved()) save({ name: "", theme: "light", id: newId(), issuedAt: Date.now() });
  }, [unlocked]);

  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [unlocked]);

  if (!hydrated) return <main className="mx-auto max-w-5xl px-5 py-10" />;

  if (!unlocked) {
    const pct = Math.round((done / Math.max(1, required.length)) * 100);
    return (
      <main className="mx-auto max-w-2xl px-5 py-16 text-center">
        <div className="glass rounded-2xl p-8">
          <div className="eyebrow">certificate of completion</div>
          <h1 className="mt-3 text-2xl font-bold text-white">Finish all {required.length} security modules to get your certificate</h1>
          <p className="mt-2 text-[14.5px] text-slate-400">
            You have completed {done} of {required.length}. Foundations is optional: finish it too and the certificate lists it. The certificate is self-paced: it confirms you worked through the
            course material, and it unlocks here, in this browser, when every module is done.
          </p>
          <div className="mx-auto mt-5 h-2 max-w-md overflow-hidden rounded-full bg-white/[0.07]">
            <div className="h-full rounded-full bg-gradient-to-r from-cyan to-violet" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 font-mono text-[12px] text-slate-400">{pct}%</div>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/progress" className="btn btn-ghost">See your progress</Link>
            <Link href="/" className="btn btn-primary">Back to the modules</Link>
          </div>
        </div>
      </main>
    );
  }

  const s = saved ?? { name: "", theme: "light" as Theme, id: "CSL-····-····", issuedAt: 0 };
  const set = (patch: Partial<Saved>) => saved && save({ ...saved, ...patch });
  const quizzes = modules.map((m) => p.quiz[m.slug]).filter(Boolean);
  const avgQuiz = quizzes.length ? Math.round((quizzes.reduce((a, q) => a + q!.score / q!.total, 0) / quizzes.length) * 100) : null;
  const flagMods = modules.filter((m) => m.hasFlag);
  const flags = flagMods.filter((m) => p.flags[m.slug]).length;
  const hours = Math.round(modules.reduce((a, m) => a + m.minutes, 0) / 60);
  const date = s.issuedAt ? new Date(s.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";
  const name = s.name.trim() || "Your name";
  const nameSize = name.length > 34 ? 38 : name.length > 26 ? 46 : name.length > 20 ? 52 : 60;
  const dark = s.theme === "dark";
  const hasName = !!s.name.trim();

  const downloadPng = async () => {
    if (!sheet.current) return;
    setBusy(true);
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(sheet.current, { pixelRatio: 2, width: W, height: H, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `uncontained-certificate-${s.id}.png`;
      a.click();
      setNote({ ok: true, text: "Certificate saved to your Downloads folder as a PNG." });
    } catch {
      setNote({ ok: false, text: "Couldn't make the image in this browser. Use Print / save as PDF instead." });
    }
    setBusy(false);
  };

  const postText =
    `I worked through the self-paced Container & Kubernetes Security course from Uncontained (hands-on container and Kubernetes security labs): ` +
    `${modules.length} hands-on modules on container escapes, image hardening, Kubernetes RBAC, GitOps attack paths and more. ` +
    `It's free and runs on your own laptop: ${REPO_URL} #ContainerSecurity #KubernetesSecurity #DevSecOps`;

  const shareLinkedIn = async () => {
    try {
      await navigator.clipboard.writeText(postText);
    } catch {
      /* clipboard blocked: the text is still prefilled in the post */
    }
    window.open(`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(postText)}`, "_blank", "noopener,noreferrer");
    setNote({ ok: true, text: "LinkedIn opened in a new tab with a suggested post (also copied to your clipboard). Attach the PNG you downloaded." });
  };

  const addToProfile = () => {
    const d = new Date(s.issuedAt || 0);
    const q = new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: "Container & Kubernetes Security (self-paced course, unverified)",
      organizationName: "Uncontained",
      issueYear: String(d.getFullYear()),
      issueMonth: String(d.getMonth() + 1),
      certUrl: REPO_URL,
    });
    window.open(`https://www.linkedin.com/profile/add?${q}`, "_blank", "noopener,noreferrer");
  };

  const c = dark
    ? { page: "#05070c", card: "#090d16", border: "#1f2a3d", text: "#e2e8f0", strong: "#ffffff", muted: "#94a3b8", accent1: "#00f0ff", accent2: "#8b5cf6", chip1: ["rgba(0,240,255,0.35)", "rgba(0,240,255,0.08)", "#a5f3fc"], chip2: ["rgba(139,92,246,0.45)", "rgba(139,92,246,0.12)", "#ddd6fe"], statBg: "rgba(15,23,42,0.6)", logo: ["rgba(0,240,255,0.45)", "rgba(0,240,255,0.1)", "#00f0ff"] }
    : { page: "#f7f9fc", card: "#ffffff", border: "#e2e8f0", text: "#0b1220", strong: "#0b1220", muted: "#475569", accent1: "#0891b2", accent2: "#7c3aed", chip1: ["#a5f3fc", "#ecfeff", "#155e75"], chip2: ["#ddd6fe", "#f5f3ff", "#5b21b6"], statBg: "transparent", logo: ["#0891b2", "#ecfeff", "#0e7490"] };
  /** A corner bracket: two 3px sides in one accent colour. */
  const corner = (v: "top" | "bottom", h: "left" | "right", col: string): React.CSSProperties => ({
    position: "absolute", width: 34, height: 34, [v]: 12, [h]: 12,
    [v === "top" ? "borderTop" : "borderBottom"]: `3px solid ${col}`,
    [h === "left" ? "borderLeft" : "borderRight"]: `3px solid ${col}`,
    [`border${v === "top" ? "Top" : "Bottom"}${h === "left" ? "Left" : "Right"}Radius`]: 8,
  });
  const counts = tracks.map((t) => ({ ...t, n: modules.filter((m) => m.track === t.id).length }));
  const stats = [
    [String(modules.filter((m) => p.completed[m.slug]).length), "modules completed"],
    [`${flags}/${flagMods.length}`, "lab flags captured"],
    [avgQuiz === null ? "—" : `${avgQuiz}%`, "average quiz score"],
    [`~${hours} h`, "of guided material"],
  ];

  return (
    <main className="cert-page mx-auto max-w-[1220px] px-5 py-8">
      <div className="cert-controls flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">certificate of completion</div>
          <h1 className="mt-1.5 text-2xl font-bold text-white">Congratulations: you finished the course</h1>
          <p className="mt-1 text-[14px] text-slate-400">Type your name, pick a style, then download, print or share it.</p>
          <p className="mt-1 text-[12.5px] text-amber-200/90">
            This certificate is self-paced and unverified: it reflects the progress saved in your browser, and nobody checks it.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[12.5px] text-slate-400">
            Name on the certificate
            <input
              value={s.name}
              maxLength={60}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="Your name"
              className="w-64 rounded-lg border border-white/10 bg-ink/80 px-3 py-2 text-[14px] text-white outline-none placeholder:text-slate-500 focus:border-cyan/60"
            />
          </label>
          <div role="radiogroup" aria-label="Certificate style" className="glass inline-flex rounded-lg p-1">
            {(["light", "dark"] as Theme[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={s.theme === t}
                onClick={() => set({ theme: t })}
                className={`rounded-md px-3 py-1.5 text-[13px] capitalize ${s.theme === t ? "bg-cyan/15 text-white" : "text-muted hover:text-slate-200"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cert-controls mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={() => void downloadPng()} disabled={!hasName || busy} title={hasName ? undefined : "Type your name first"}>
          {busy ? "Preparing…" : "Download PNG"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => window.print()} disabled={!hasName} title={hasName ? undefined : "Type your name first"}>
          Print / save as PDF
        </button>
        <span aria-hidden className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />
        <button type="button" className="btn btn-ghost" onClick={() => void shareLinkedIn()} disabled={!hasName} title={hasName ? undefined : "Type your name first"}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="mr-1.5 inline -translate-y-px"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" /></svg>
          Share on LinkedIn
        </button>
        <button type="button" className="btn btn-ghost" onClick={addToProfile} disabled={!hasName} title={hasName ? undefined : "Type your name first"}>
          Add to LinkedIn profile
        </button>
      </div>
      {note && <p role="status" className={`cert-controls mt-2 text-[13px] ${note.ok ? "text-ok" : "text-danger"}`}>{note.text}</p>}
      <p className="cert-controls mt-2 text-[12px] text-muted">
        PDF: in the print dialog choose “Save as PDF”, A4, landscape, and turn on “Background graphics”. The LinkedIn buttons open
        linkedin.com in a new tab; nothing is sent until you post or save there.
      </p>

      <div ref={box} className="cert-frame mt-6 w-full" style={{ height: H * scale }}>
        <div className="cert-sheet" style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <div ref={sheet} style={{ width: W, height: H, boxSizing: "border-box", padding: 28, background: c.page, color: c.text, fontFamily: "var(--font-sans)", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
            <div
              style={{
                position: "relative", width: "100%", height: "100%", boxSizing: "border-box", border: `1.5px solid ${dark ? c.border : "#cbd5e1"}`, borderRadius: 16,
                backgroundColor: c.card, padding: "44px 60px 40px", display: "flex", flexDirection: "column", overflow: "hidden",
                backgroundImage: dark ? "linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)" : undefined,
                backgroundSize: dark ? "32px 32px" : undefined,
              }}
            >
              <span aria-hidden style={corner("top", "left", c.accent1)} />
              <span aria-hidden style={corner("top", "right", c.accent2)} />
              <span aria-hidden style={corner("bottom", "left", c.accent2)} />
              <span aria-hidden style={corner("bottom", "right", c.accent1)} />

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 9, border: `1.5px solid ${c.logo[0]}`, background: c.logo[1], display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 500, color: c.logo[2] }}>{"//"}</div>
                  <div style={{ fontSize: 20, fontWeight: 650, letterSpacing: "-0.01em", color: c.strong }}>Uncontained</div>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", color: c.muted }}>Self-paced · hands-on training</div>
              </div>

              <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500, letterSpacing: "0.32em", textTransform: "uppercase", color: dark ? c.accent1 : "#0e7490" }}>Certificate of completion</div>
                <div style={{ marginTop: 22, fontSize: 17, color: c.muted }}>This certifies that</div>
                <div style={{ marginTop: 10, fontSize: nameSize, lineHeight: 1.1, fontWeight: 650, letterSpacing: "-0.02em", color: s.name.trim() ? c.strong : c.muted, maxWidth: 900, overflowWrap: "anywhere" }}>{name}</div>
                <div aria-hidden style={{ marginTop: 14, width: 360, height: 2, borderRadius: 2, background: `linear-gradient(90deg, ${c.accent1}, ${c.accent2})` }} />
                <div style={{ marginTop: 18, fontSize: 17, color: c.muted }}>has completed the self-paced course</div>
                <div style={{ marginTop: 8, fontSize: 30, fontWeight: 650, letterSpacing: "-0.01em", color: c.strong }}>Container &amp; Kubernetes Security</div>
                <div style={{ marginTop: 16, display: "flex", gap: 10, justifyContent: "center" }}>
                  {counts.map((t) => {
                    const ch = t.accent === "violet" ? c.chip2 : c.chip1;
                    return (
                      <div key={t.id} style={{ padding: "7px 14px", borderRadius: 999, border: `1.5px solid ${ch[0]}`, background: ch[1], fontSize: 14, color: ch[2] }}>
                        {t.title} · {t.n} modules
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: 30, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", width: 760, border: `1.5px solid ${c.border}`, borderRadius: 12, background: c.statBg }}>
                  {stats.map(([v, l], i) => (
                    <div key={l} style={{ padding: "14px 10px", borderRight: i < 3 ? `1.5px solid ${c.border}` : undefined }}>
                      <div style={{ fontSize: 28, fontWeight: 650, color: c.strong }}>{v}</div>
                      <div style={{ marginTop: 2, fontSize: 13, color: c.muted }}>{l}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40, paddingTop: 18, borderTop: `1.5px solid ${c.border}` }}>
                <div style={{ display: "flex", gap: 28, flexShrink: 0 }}>
                  {[["Completed", date, false], ["Reference", s.id, true], ["Course", REPO_URL.replace(/^https:\/\//, ""), true]].map(([k, v, mono]) => (
                    <div key={k as string}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: dark ? c.muted : "#64748b" }}>{k}</div>
                      <div style={{ marginTop: 4, fontSize: 15, fontWeight: 500, whiteSpace: "nowrap", fontFamily: mono ? "var(--font-mono)" : undefined }}>{v}</div>
                    </div>
                  ))}
                </div>
                <div style={{ maxWidth: 320, textAlign: "right", fontSize: 11.5, lineHeight: 1.45, color: dark ? c.muted : "#64748b" }}>
                  Self-paced and unverified: progress was recorded by the learner in their own browser and is not checked by anyone. It records completion of the course material, not a supervised exam or an assessment of skill.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
