import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import LessonView from "@/components/lesson/LessonView";
import References from "@/components/lesson/References";
import TermCards from "@/components/lesson/TermCards";
import { getModule, getTracks } from "@/lib/content";
import { SOLVED_COOKIE, flagMatches } from "@/lib/lab/flag";
import { renderLesson } from "@/lib/mdx";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const mod = await getModule((await params).slug);
  return { title: mod?.title ?? "Module not found" };
}

export default async function ModulePage({ params }: Params) {
  const { slug } = await params;
  const mod = await getModule(slug);
  if (!mod) notFound();
  const track = (await getTracks()).find((t) => t.id === mod.track)!;
  const lesson = await renderLesson(mod.mdx);
  // The answer key is only rendered for a browser that proved it has the flag (cookie from the verify API),
  // so it is never in the page source before that.
  const solved = (await cookies()).get(SOLVED_COOKIE)?.value;
  const unlocked =
    !!mod.debrief && !!mod.lab.flagSha256 && !!solved && flagMatches(Buffer.from(solved, "base64url").toString("utf8"), mod.lab.flagSha256);
  const debrief = unlocked ? await renderLesson(mod.debrief!) : null;
  const ref = (m: typeof mod.prev) => (m ? { slug: m.slug, title: m.title } : null);

  return (
    <LessonView
      slug={mod.slug}
      title={mod.title}
      summary={mod.summary}
      objectives={mod.objectives ?? []}
      trackTitle={track.title}
      beta={track.beta}
      accent={track.accent}
      order={mod.order}
      difficulty={mod.difficulty}
      minutes={mod.minutes}
      tags={mod.tags}
      lab={{ type: mod.lab.type, brief: mod.lab.brief, verify: mod.lab.verify, flagHint: mod.lab.flagHint, isolation: mod.lab.isolation }}
      quiz={mod.quiz}
      steps={mod.steps}
      solution={mod.solution}
      prev={ref(mod.prev)}
      next={ref(mod.next)}
      lesson={lesson}
      hasDebrief={!!mod.debrief}
      debrief={debrief}
      terms={
        <>
          <TermCards terms={mod.terms} />
          <References refs={mod.references} />
        </>
      }
    />
  );
}
