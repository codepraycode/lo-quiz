import { ACTION_CARD, ActionArrow, Collapsible } from "@lo-quiz/ui";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { NEW_EXERCISE, showDate } from "@/lib/exercises";
import { countByExercise, gamesText } from "@/lib/games";
import { createClient } from "@/lib/supabase/server";
import { createExercise } from "./exercises/actions";
import { ExerciseForm } from "./exercises/ExerciseForm";
import { StatusTag } from "./exercises/StatusTag";

export default async function AdminPage() {
    await requireAdmin();
    const supabase = await createClient();
    const { data: exercises, error } = await supabase
        .from("exercise")
        .select("id, title, exercise_date, lesson_no, status")
        .order("exercise_date", { ascending: false })
        .order("created_at", { ascending: false });
    // An empty list would look like every exercise had gone.
    if (error) throw new Error(`Couldn't load the exercises: ${error.message}`);
    const churchName = await getChurchName(supabase);
    // How many games each exercise has results for, to show on its card.
    const { data: played, error: playedError } = await supabase
        .from("results_upload")
        .select("session!inner(exercise_id)");
    if (playedError) throw new Error(`Couldn't load the results: ${playedError.message}`);
    const gameCounts = countByExercise(
        (played ?? []).map((row) => ({ exerciseId: row.session.exercise_id })),
    );

    return (
        <>
            <h1 className="font-display text-3xl font-bold tracking-tight">Exercises</h1>
            {churchName === null && (
                <p role="alert" className="mt-4 rounded-2xl border border-gold/40 bg-gold/10 p-5">
                    <Link href="/admin/branding" className="font-bold text-goldink underline">
                        Set the church name
                    </Link>
                    . Exercises can't be marked ready without it.
                </p>
            )}

            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Collapsible title="All exercises" hint={exercises.length} defaultOpen>
                    {exercises.length === 0 ? (
                        <p className="text-mist">No exercises yet. Create the first one.</p>
                    ) : (
                        // A long list scrolls inside its own box. Each exercise is a card to open.
                        <ul className="max-h-[min(36rem,65vh)] space-y-3 overflow-y-auto p-1 pr-2">
                            {exercises.map((exercise) => (
                                <li key={exercise.id}>
                                    <Link
                                        href={`/admin/exercises/${exercise.id}`}
                                        className={ACTION_CARD}
                                    >
                                        <span className="min-w-0 flex-1 space-y-1.5">
                                            <span className="block break-words font-display text-lg font-bold leading-snug">
                                                {exercise.title}
                                            </span>
                                            <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-mist">
                                                <StatusTag status={exercise.status} />
                                                {gameCounts.has(exercise.id) && (
                                                    <span className="font-semibold text-royal">
                                                        {gamesText(
                                                            gameCounts.get(exercise.id) ?? 0,
                                                        )}
                                                    </span>
                                                )}
                                                <span>
                                                    {showDate(exercise.exercise_date)}
                                                    {exercise.lesson_no !== null &&
                                                        ` · Lesson ${exercise.lesson_no}`}
                                                </span>
                                            </span>
                                        </span>
                                        <ActionArrow />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Collapsible>
                <Collapsible title="New exercise">
                    <ExerciseForm
                        action={createExercise}
                        values={NEW_EXERCISE}
                        submitLabel="Create exercise"
                    />
                </Collapsible>
            </div>
        </>
    );
}
