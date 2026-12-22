import type { Metadata } from "next";
import CertificateView, { type CertModule } from "@/components/certificate/CertificateView";
import { getTracks, listModules } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Certificate" };

export default async function CertificatePage() {
  const [tracks, mods] = await Promise.all([getTracks(), listModules()]);
  const required = new Set(tracks.filter((t) => t.required).map((t) => t.id));
  const modules: CertModule[] = mods.filter((m) => required.has(m.track)).map((m) => ({ slug: m.slug, title: m.title, track: m.track, hasFlag: m.lab.verify === "flag", minutes: m.minutes }));
  return <CertificateView tracks={tracks.filter((t) => t.required).map((t) => ({ id: t.id, title: t.title }))} modules={modules} />;
}
