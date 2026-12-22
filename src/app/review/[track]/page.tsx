import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReviewQuiz from "@/components/review/ReviewQuiz";
import { getTracks } from "@/lib/content";
import { drawReview } from "@/lib/review";

export const dynamic = "force-dynamic";

const SIZE = 10;
type Params = { params: Promise<{ track: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { track } = await params;
  const t = (await getTracks()).find((x) => x.id === track);
  return { title: t ? `${t.title} review` : "Review not found" };
}

export default async function ReviewPage({ params }: Params) {
  const { track: id } = await params;
  const track = (await getTracks()).find((t) => t.id === id);
  if (!track) notFound();
  const { quiz, modules } = await drawReview(id, SIZE);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <nav className="font-mono text-[11.5px] text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-white">Dashboard</Link>
        <span className="mx-1.5">/</span>
        <span>{track.title}</span>
      </nav>
      <h1 className="mt-5 text-3xl font-bold tracking-tight text-white">{track.title}: review</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-400">
        {quiz.length} questions drawn at random from all {modules} modules in this track, to check what has stuck.
        Each explanation names the module to revisit. Reload the page for a new set.
      </p>
      <ReviewQuiz key={quiz.map((q) => q.question).join("|")} id={`review-${track.id}`} quiz={quiz} />
      <div className="mt-10 flex flex-wrap gap-3 border-t border-white/[0.06] pt-6">
        <Link href="/" className="btn btn-ghost">← Dashboard</Link>
        <a href={`/review/${track.id}`} className="btn btn-primary">New set of questions</a>
      </div>
    </main>
  );
}
