import { CARD, EYEBROW, ScriptureText, ScriptureVerse, Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import { Logos } from "@/components/Logos";
import { showDate } from "@/lib/exercises";
import { findByToken } from "@/lib/submission-store";
import { submissionsOpen } from "@/lib/submissions";
import { CLOSED, tokenSchema } from "@/lib/submit";
import { turnstileKeys } from "@/lib/turnstile";
import { SubmitForm } from "./SubmitForm";

// The address holds the secret: keep it out of search engines and other sites' logs.
export const metadata: Metadata = {
    title: "Send a question",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function SubmitPage({ params }: PageProps<"/submit/[token]">) {
    const token = tokenSchema.safeParse((await params).token);
    const exercise = token.success ? await findByToken(token.data) : null;
    const open = exercise !== null && submissionsOpen(exercise);

    return (
        <div className="min-h-screen bg-wash bg-fixed">
            <div className="bg-dawn text-white shadow-card">
                <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
                    <Wordmark className="text-2xl" />
                    <Logos size="sm" />
                </div>
            </div>
            <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
                {!open || !token.success ? (
                    <p role="alert" className={`${CARD} p-5 text-mist`}>
                        {CLOSED}
                    </p>
                ) : (
                    <>
                        <header className="space-y-1">
                            <p className={EYEBROW}>Send a question</p>
                            <h1 className="break-words font-display text-3xl font-bold tracking-tight">
                                {exercise.title}
                            </h1>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-mist">
                                {[
                                    showDate(exercise.exercise_date),
                                    exercise.lesson_no !== null && `Lesson ${exercise.lesson_no}`,
                                    exercise.lesson_topic,
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                                {exercise.bible_passage && (
                                    <span>
                                        <ScriptureText text={exercise.bible_passage} />
                                    </span>
                                )}
                            </p>
                            {exercise.memory_verse && (
                                <ScriptureVerse text={exercise.memory_verse} label="Memory verse" />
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
        </div>
    );
}
