import { ACTION_CARD, ActionArrow, button, Collapsible, Icon } from "@lo-quiz/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { QuestionEditor } from "@/components/QuestionEditor";
import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { showDate, toValues } from "@/lib/exercises";
import { gamesText } from "@/lib/games";
import { IMAGE_BUCKET } from "@/lib/question-image";
import { newQuestion, toQuestionValues } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import { updateExercise } from "../actions";
import { ExerciseForm } from "../ExerciseForm";
import { QuestionList } from "../QuestionList";
import { saveQuestion, startImageUpload } from "../question-actions";
import { ReadyPanel } from "../ReadyPanel";
import { StatusTag } from "../StatusTag";
import { SubmissionPanel } from "../SubmissionPanel";

/** One exercise. `?question=new` or `?question=<id>` shows the question editor instead. */
export default async function ExercisePage({
    params,
    searchParams,
}: PageProps<"/admin/exercises/[id]">) {
    await requireAdmin();
    const id = z.guid().safeParse((await params).id);
    if (!id.success) notFound();

    const supabase = await createClient();
    const [exerciseResult, questionResult, gamesResult] = await Promise.all([
        supabase.from("exercise").select("*").eq("id", id.data).maybeSingle(),
        supabase
            .from("question")
            .select("*")
            .eq("exercise_id", id.data)
            .order("position", { nullsFirst: false })
            .order("created_at"),
        // Games whose results have arrived, whatever state the exercise is in now.
        supabase
            .from("results_upload")
            .select("session_id, session!inner(exercise_id)", { count: "exact", head: true })
            .eq("session.exercise_id", id.data),
    ]);
    const error = exerciseResult.error ?? questionResult.error ?? gamesResult.error;
    if (error) throw new Error(`Couldn't load the exercise: ${error.message}`);
    const exercise = exerciseResult.data;
    if (!exercise) notFound();

    const questions = questionResult.data ?? [];
    const games = gamesResult.count ?? 0;
    const churchName = await getChurchName(supabase);
    const page = `/admin/exercises/${exercise.id}`;
    const { question: wanted } = await searchParams;

    if (wanted !== undefined) {
        const editing = questions.find((question) => question.id === wanted);
        if (!editing && wanted !== "new") notFound();

        // Only approved questions are played, so one that isn't yet is previewed as the last.
        const approved = questions.filter((question) => question.status === "approved");
        const index = approved.findIndex((question) => question.id === editing?.id);
        const total = index < 0 ? approved.length + 1 : approved.length;
        // The bucket is private, so the browser needs a link that lasts a while.
        const picture = editing?.image_path
            ? await supabase.storage.from(IMAGE_BUCKET).createSignedUrl(editing.image_path, 3600)
            : null;

        return (
            <>
                <Link href={page} className={`${button("ghost", "sm")} -ml-2 max-w-full`}>
                    <Icon name="arrowLeft" className="h-4 w-4" />
                    <span className="truncate">{exercise.title}</span>
                </Link>
                <h1 className="mb-4 mt-2 font-display text-3xl font-bold tracking-tight">
                    {editing ? "Edit question" : "New question"}
                </h1>
                {/* A new key gives each question its own form. */}
                <QuestionEditor
                    key={editing?.id ?? "new"}
                    startUpload={startImageUpload.bind(null, exercise.id)}
                    imageUrl={picture?.data?.signedUrl ?? null}
                    values={editing ? toQuestionValues(editing) : newQuestion()}
                    save={saveQuestion.bind(null, exercise.id, editing?.id ?? null)}
                    back={page}
                    number={index < 0 ? total : index + 1}
                    total={total}
                />
            </>
        );
    }

    return (
        <>
            <Link href="/admin" className={`${button("ghost", "sm")} -ml-2`}>
                <Icon name="arrowLeft" className="h-4 w-4" />
                All exercises
            </Link>
            <div className="mb-4 mt-2 space-y-2">
                <h1 className="break-words font-display text-3xl font-bold leading-tight tracking-tight">
                    {exercise.title}
                </h1>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-mist">
                    <StatusTag status={exercise.status} />
                    <span>{showDate(exercise.exercise_date)}</span>
                </p>
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-2">
                {/* On a phone the state of the exercise comes first; on a laptop it sits on the right. */}
                <div className="space-y-4 lg:order-2">
                    <ReadyPanel
                        exerciseId={exercise.id}
                        status={exercise.status}
                        approved={questions.filter((q) => q.status === "approved").length}
                        pending={questions.filter((q) => q.status === "pending").length}
                        named={churchName !== null}
                    />
                    {(games > 0 || ["played", "archived"].includes(exercise.status)) && (
                        <Link
                            href={`/admin/exercises/${exercise.id}/results`}
                            className={ACTION_CARD}
                        >
                            <span className="min-w-0 flex-1">
                                <span className="block font-display text-lg font-bold">
                                    Results and transcripts
                                </span>
                                <span className="block text-sm text-mist">
                                    {games === 0 ? "No games received yet" : gamesText(games)}
                                </span>
                            </span>
                            <ActionArrow />
                        </Link>
                    )}
                    <div className="empty:hidden">
                        <SubmissionPanel exercise={exercise} />
                    </div>
                </div>
                <div className="lg:order-1">
                    <Collapsible title="Exercise details">
                        {/* A new key gives each exercise its own form. */}
                        <ExerciseForm
                            key={exercise.id}
                            action={updateExercise.bind(null, exercise.id)}
                            values={toValues(exercise)}
                            submitLabel="Save changes"
                        />
                    </Collapsible>
                </div>
            </div>
            <div className="mt-4">
                <Collapsible title="Questions" hint={questions.length} defaultOpen>
                    <QuestionList
                        exerciseId={exercise.id}
                        exerciseStatus={exercise.status}
                        questions={questions}
                    />
                </Collapsible>
            </div>
        </>
    );
}
