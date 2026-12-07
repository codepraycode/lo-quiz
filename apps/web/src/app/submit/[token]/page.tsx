import type { Metadata } from "next";
import { showDate } from "@/lib/exercises";
import { findByToken } from "@/lib/submission-store";
import { submissionsOpen } from "@/lib/submissions";
import { CLOSED, tokenSchema } from "@/lib/submit";
import { turnstileKeys } from "@/lib/turnstile";
import { SubmitForm } from "./SubmitForm";

// The address holds the secret: keep it out of search engines and other sites' logs.
export const metadata: Metadata = {
    title: "Send a question · Lo! Quiz",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function SubmitPage({ params }: PageProps<"/submit/[token]">) {
    const token = tokenSchema.safeParse((await params).token);
    const exercise = token.success ? await findByToken(token.data) : null;
    const open = exercise !== null && submissionsOpen(exercise);

    return (
        <main className="mx-auto max-w-2xl space-y-4 p-4">
            <p className="font-display text-xl font-bold">
                Lo<span className="text-gold">!</span> Quiz
            </p>
            {!open || !token.success ? (
                <p role="alert">{CLOSED}</p>
            ) : (
                <>
                    <header>
                        <h1 className="break-words font-display text-2xl font-bold">
                            {exercise.title}
                        </h1>
                        <p className="opacity-70">
                            {[
                                showDate(exercise.exercise_date),
                                exercise.lesson_no !== null && `Lesson ${exercise.lesson_no}`,
                                exercise.lesson_topic,
                                exercise.bible_passage,
                            ]
                                .filter(Boolean)
                                .join(" · ")}
                        </p>
                        {exercise.memory_verse && (
                            <p className="mt-2 break-words">
                                Memory verse: {exercise.memory_verse}
                            </p>
                        )}
                    </header>
                    <SubmitForm
                        token={token.data}
                        exerciseId={exercise.id}
                        botCheckKey={turnstileKeys()?.site ?? null}
                    />
                </>
            )}
        </main>
    );
}
