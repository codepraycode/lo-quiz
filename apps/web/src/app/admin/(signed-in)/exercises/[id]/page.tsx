import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { statusName, toValues } from "@/lib/exercises";
import { createClient } from "@/lib/supabase/server";
import { updateExercise } from "../actions";
import { ExerciseForm } from "../ExerciseForm";

export default async function ExercisePage({ params }: PageProps<"/admin/exercises/[id]">) {
    await requireAdmin();
    const id = z.guid().safeParse((await params).id);
    if (!id.success) notFound();

    const supabase = await createClient();
    const { data: exercise, error } = await supabase
        .from("exercise")
        .select("*")
        .eq("id", id.data)
        .maybeSingle();
    if (error) throw new Error(`Couldn't load the exercise: ${error.message}`);
    if (!exercise) notFound();

    return (
        <>
            <Link href="/admin" className="underline opacity-70">
                ← All exercises
            </Link>
            <h1 className="mt-3 break-words font-display text-2xl font-bold">{exercise.title}</h1>
            <p className="mb-6 opacity-70">{statusName(exercise.status)}</p>
            {/* A new key gives each exercise its own form. */}
            <ExerciseForm
                key={exercise.id}
                action={updateExercise.bind(null, exercise.id)}
                values={toValues(exercise)}
                submitLabel="Save changes"
            />
        </>
    );
}
