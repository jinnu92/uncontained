import type { Metadata } from "next";
import thirdParty from "@/data/third-party.json";

export const metadata: Metadata = { title: "Credits & references" };

type Dep = { name: string; version: string; license: string; url: string; direct: boolean };

const LAB = [
  {
    name: "Kubernetes Goat",
    by: "Madhu Akula",
    license: "MIT",
    url: "https://github.com/madhuakula/kubernetes-goat",
    use: "The deliberately vulnerable scenarios behind the Kubernetes track (v2.3.0, manifests patched to run on Apple silicon with preloaded images).",
  },
  {
    name: "kube-bench",
    by: "Aqua Security",
    license: "Apache-2.0",
    url: "https://github.com/aquasecurity/kube-bench",
    use: "CIS Kubernetes Benchmark checks in the tools module (v0.17.0 job manifest; bundles CIS profiles up to 2.0, while the current benchmark is 2.1.0).",
  },
  {
    name: "kind",
    by: "Kubernetes SIGs",
    license: "Apache-2.0",
    url: "https://kind.sigs.k8s.io/",
    use: "Runs the local practice cluster (installed separately by each learner).",
  },
];

const STANDARDS = [
  { name: "OWASP Kubernetes Top 10 (2025 edition)", url: "https://kubernetes-top10.owasp.org/", by: "OWASP Foundation" },
  { name: "OWASP Docker Security Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html", by: "OWASP Foundation" },
  { name: "OWASP Kubernetes Security Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Kubernetes_Security_Cheat_Sheet.html", by: "OWASP Foundation" },
  { name: "CIS Docker Benchmark v1.9.1", url: "https://www.cisecurity.org/benchmark/docker", by: "Center for Internet Security" },
  { name: "CIS Kubernetes Benchmark v2.1.0", url: "https://www.cisecurity.org/benchmark/kubernetes", by: "Center for Internet Security" },
  { name: "Kubernetes Hardening Guide v1.2", url: "https://media.defense.gov/2022/Aug/29/2003066362/1/1/0/CTR_KUBERNETES_HARDENING_GUIDANCE_1.2_20220829.PDF", by: "NSA & CISA (August 2022, the current edition)" },
  { name: "MITRE ATT&CK: Containers matrix", url: "https://attack.mitre.org/matrices/enterprise/containers/", by: "MITRE" },
  { name: "Kubernetes documentation: Security", url: "https://kubernetes.io/docs/concepts/security/", by: "The Kubernetes Authors" },
];

const BUILT_WITH = ["next", "react", "three", "@react-three/fiber", "@react-three/drei", "framer-motion", "@xterm/xterm", "shiki", "next-mdx-remote", "zod", "@fontsource-variable/inter", "@fontsource-variable/jetbrains-mono"];

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-cyan underline decoration-cyan/30 underline-offset-4 hover:decoration-cyan">
      {children}
    </a>
  );
}

export default function Credits() {
  const deps = thirdParty as Dep[];
  const main = BUILT_WITH.map((n) => deps.find((d) => d.name === n && d.direct) ?? deps.find((d) => d.name === n)).filter((d): d is Dep => !!d);
  const counts = deps.reduce<Record<string, number>>((a, d) => ({ ...a, [d.license]: (a[d.license] ?? 0) + 1 }), {});

  return (
    <main className="mx-auto max-w-4xl px-5 pb-24 pt-12">
      <div className="eyebrow">credits & references</div>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Standing on other people&apos;s work</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-400">
        This course uses open-source labs, public standards and published incident reports. Each module lists its own
        sources at the end of the lesson. Thank you to everyone below.
      </p>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-white">Practice labs and tools</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {LAB.map((l) => (
            <article key={l.name} className="glass rounded-xl p-4">
              <h3 className="font-semibold"><Ext href={l.url}>{l.name}</Ext></h3>
              <p className="mt-0.5 font-mono text-[11.5px] text-muted">{l.by} · {l.license}</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">{l.use}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-white">Standards and frameworks</h2>
        <p className="mt-2 text-[13.5px] text-slate-400">Versions checked December 2026. Module tags use the OWASP 2025 numbering.</p>
        <ul className="mt-3 space-y-2 text-[14px]">
          {STANDARDS.map((s) => (
            <li key={s.name}>
              <Ext href={s.url}>{s.name}</Ext> <span className="text-slate-400">· {s.by}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-white">Built with</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="text-slate-300">
              <tr className="border-b border-white/10"><th className="py-2 pr-4 font-semibold">Package</th><th className="py-2 pr-4 font-semibold">Version</th><th className="py-2 font-semibold">Licence</th></tr>
            </thead>
            <tbody>
              {main.map((d) => (
                <tr key={d.name} className="border-b border-white/[0.05]">
                  <td className="py-2 pr-4"><Ext href={d.url}>{d.name}</Ext></td>
                  <td className="py-2 pr-4 font-mono text-[12.5px] text-slate-400">{d.version}</td>
                  <td className="py-2 font-mono text-[12.5px] text-slate-400">{d.license}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[13.5px] leading-relaxed text-slate-400">
          Counting everything they depend on, including platform-specific optional packages, the app&apos;s production dependencies are {deps.length} open-source packages:{" "}
          {Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l} (${n})`).join(", ")}. The full list with
          every licence text is in <code className="font-mono text-cyan">THIRD_PARTY_NOTICES.md</code> in the repository.
          Fonts: Inter and JetBrains Mono, SIL Open Font License 1.1.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-white">Incidents</h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">
          Incidents described in the lessons are public, documented cases, linked to their original reports in each
          module&apos;s References section. Figures are approximate where reports differ.
        </p>
      </section>
    </main>
  );
}
