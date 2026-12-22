import Dashboard, { type DashTrack } from "@/components/dashboard/Dashboard";
import { getTracks, listModules } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [tracks, mods] = await Promise.all([getTracks(), listModules()]);
  const data: DashTrack[] = tracks.map((t) => ({
    ...t,
    modules: mods
      .filter((m) => m.track === t.id)
      .map((m) => ({
        slug: m.slug,
        order: m.order,
        title: m.title,
        summary: m.summary,
        difficulty: m.difficulty,
        minutes: m.minutes,
        hasFlag: m.lab.verify === "flag",
        labType: m.lab.type,
        stepCount: m.stepCount,
        hasQuiz: m.hasQuiz,
      })),
  }));
  return <Dashboard tracks={data} />;
}
