import type { Metadata } from "next";
import CertificateView, { type CertModule } from "@/components/certificate/CertificateView";
import { getTracks, listModules } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Certificate" };

export default async function CertificatePage() {
  const [tracks, mods] = await Promise.all([getTracks(), listModules()]);
  const modules: CertModule[] = mods.map((m) => ({ slug: m.slug, title: m.title, track: m.track, hasFlag: m.lab.verify === "flag", minutes: m.minutes }));
  return <CertificateView tracks={tracks.map((t) => ({ id: t.id, title: t.title, required: t.required, accent: t.accent }))} modules={modules} />;
}
