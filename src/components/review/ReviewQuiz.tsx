"use client";
import Quiz from "@/components/lesson/Quiz";
import type { Quiz as QuizData } from "@/lib/schema";

/** A mixed review quiz. Its best score is kept under its own key, separate from the module quizzes. */
export default function ReviewQuiz({ id, quiz }: { id: string; quiz: QuizData }) {
  return <Quiz slug={id} quiz={quiz} onPassed={() => {}} />;
}
