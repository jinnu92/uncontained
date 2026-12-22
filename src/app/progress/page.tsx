import type { Metadata } from "next";
import ProgressView, { type ProgressTrack } from "@/components/progress/ProgressView";
import { getTracks, listModules } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your progress" };

export default async function ProgressPage() {
  const [tracks, mods] = await Promise.all([getTracks(), listModules()]);
  const data: ProgressTrack[] = tracks.map((t) => ({
    id: t.id,
    title: t.title,
    accent: t.accent,
    required: t.required,
    beta: t.beta,
    modules: mods
      .filter((m) => m.track === t.id)
      .map((m) => ({ slug: m.slug, order: m.order, title: m.title, stepCount: m.stepCount, hasQuiz: m.hasQuiz, hasFlag: m.lab.verify === "flag" })),
  }));
  return <ProgressView tracks={data} />;
}
