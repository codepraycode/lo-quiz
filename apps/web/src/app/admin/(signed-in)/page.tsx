import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { NEW_EXERCISE, showDate, statusName } from "@/lib/exercises";
import { createClient } from "@/lib/supabase/server";
import { createExercise } from "./exercises/actions";
import { ExerciseForm } from "./exercises/ExerciseForm";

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

    return (
        <>
            <h1 className="font-display text-2xl font-bold">Exercises</h1>
            {churchName === null && (
                <p role="alert" className="mt-4 rounded-lg border border-gold p-4">
                    <Link href="/admin/branding" className="font-bold text-gold underline">
                        Set the church name
                    </Link>
                    . Exercises can't be marked ready without it.
                </p>
            )}

            <details className="mt-4 rounded-lg border border-white/15 p-4">
                <summary className="cursor-pointer font-bold text-gold">New exercise</summary>
                <div className="mt-4">
                    <ExerciseForm
                        action={createExercise}
                        values={NEW_EXERCISE}
                        submitLabel="Create exercise"
                    />
                </div>
            </details>

            {exercises.length === 0 ? (
                <p className="mt-6 opacity-70">No exercises yet. Create the first one above.</p>
            ) : (
                <ul className="mt-6 divide-y divide-white/15">
                    {exercises.map((exercise) => (
                        <li key={exercise.id}>
                            <Link
                                href={`/admin/exercises/${exercise.id}`}
                                className="flex flex-wrap items-baseline justify-between gap-2 py-3"
                            >
                                <span className="break-words font-bold">{exercise.title}</span>
                                <span className="opacity-70">
                                    {showDate(exercise.exercise_date)}
                                    {exercise.lesson_no !== null &&
                                        ` · Lesson ${exercise.lesson_no}`}
                                    {` · ${statusName(exercise.status)}`}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
