// What the cloud holds about the games played from an exercise. Read as the signed-in admin,
// so row level security applies.
import { resultsRecordSchema } from "@lo-quiz/shared";
import { z } from "zod";
import { getChurchName } from "./church";
import { type Game, peopleIn } from "./games";
import { createClient } from "./supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export async function getExerciseDetails(supabase: Client, exerciseId: string) {
    const { data, error } = await supabase
        .from("exercise")
        .select("id, title, exercise_date, lesson_no, lesson_topic, bible_passage, memory_verse")
        .eq("id", exerciseId)
        .maybeSingle();
    if (error) throw new Error(`Couldn't load the exercise: ${error.message}`);
    return data;
}

/** Every game of this exercise whose results have arrived, the latest first. */
export async function getResults(supabase: Client, exerciseId: string) {
    const { data, error } = await supabase
        .from("results_upload")
        .select("session_id, payload, session!inner(exercise_id, started_at)")
        .eq("session.exercise_id", exerciseId);
    if (error) throw new Error(`Couldn't load the results: ${error.message}`);
    return data
        .map((row) => resultsRecordSchema.parse(row.payload))
        .sort((a, b) => b.startedAt - a.startedAt);
}

/** What a transcript of one game needs, or null if there is no such game of this exercise. */
export async function loadGame(exerciseId: string, sessionId: string) {
    const ids = z.tuple([z.guid(), z.guid()]).safeParse([exerciseId, sessionId]);
    if (!ids.success) return null;

    const supabase = await createClient();
    const [exercise, results, churchName] = await Promise.all([
        getExerciseDetails(supabase, exerciseId),
        getResults(supabase, exerciseId),
        getChurchName(supabase),
    ]);
    const record = results.find((r) => r.sessionId === sessionId);
    return exercise && record ? { exercise, record, churchName } : null;
}

export const missing = () => new Response("Not found", { status: 404 });

export const download = (body: BodyInit, type: string, name: string) =>
    new Response(body, {
        headers: {
            "Content-Type": type,
            "Content-Disposition": `attachment; filename="${name}"`,
            // Names and phone numbers: no cache keeps a copy.
            "Cache-Control": "private, no-store",
        },
    });

/** Every game whose results have arrived, the latest first, whatever state its exercise is in. */
export async function listGames(supabase: Client): Promise<Game[]> {
    const { data, error } = await supabase
        .from("results_upload")
        .select(
            "session_id, source, payload, session!inner(exercise_id, started_at, exercise!inner(title, exercise_date))",
        );
    if (error) throw new Error(`Couldn't load the games: ${error.message}`);
    return data
        .map((row) => ({
            sessionId: row.session_id,
            exerciseId: row.session.exercise_id,
            title: row.session.exercise.title,
            date: row.session.exercise.exercise_date,
            startedAt: row.session.started_at,
            source: row.source === "file" ? ("file" as const) : ("console" as const),
            people: peopleIn(row.payload),
        }))
        .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
}
