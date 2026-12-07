import { formatScore } from "@lo-quiz/shared";
import { button } from "@lo-quiz/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { getExerciseDetails, getResults } from "@/lib/session-results";
import { createClient } from "@/lib/supabase/server";
import { showTime } from "@/lib/transcript";
import { deleteGameResults } from "./actions";
import { DeleteGameButton } from "./DeleteGameButton";

const BUTTON = button("soft");

export default async function ExerciseResultsPage({
    params,
}: PageProps<"/admin/exercises/[id]/results">) {
    await requireAdmin();
    const id = z.guid().safeParse((await params).id);
    if (!id.success) notFound();

    const supabase = await createClient();
    const [exercise, results] = await Promise.all([
        getExerciseDetails(supabase, id.data),
        getResults(supabase, id.data),
    ]);
    if (!exercise) notFound();

    return (
        <section className="space-y-4">
            <Link
                href={`/admin/exercises/${id.data}`}
                className="text-sm text-mist transition hover:text-ink"
            >
                ← Back to the exercise
            </Link>
            <h1 className="break-words font-display text-3xl font-bold tracking-tight">
                Results: {exercise.title}
            </h1>
            <p className="text-mist">
                {results.length === 0 ? "No results yet. " : "A game missing? "}A laptop sends its
                results by itself when it has internet, or you can{" "}
                <Link href="/admin/results" className="underline">
                    upload a results file
                </Link>
                .
            </p>
            <div className="grid items-start gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,26rem),1fr))]">
                {results.map((record) => {
                    const base = `/admin/exercises/${id.data}/results/${record.sessionId}/transcript`;
                    const players = record.participants
                        .filter((p) => !p.removed)
                        .sort((a, b) => a.fullName.localeCompare(b.fullName, "en"));
                    return (
                        <section
                            key={record.sessionId}
                            className="space-y-3 rounded-2xl border border-ink/10 bg-white p-5 shadow-card"
                        >
                            <h2 className="font-display text-lg font-bold">
                                Played {showTime(record.startedAt)} ·{" "}
                                {players.length === 1
                                    ? "1 participant"
                                    : `${players.length} participants`}
                            </h2>
                            <ol className="divide-y divide-ink/10">
                                {record.groupResults.map((result) => (
                                    <li key={result.groupIndex} className="flex gap-3 py-2">
                                        <span className="w-8">{result.position}.</span>
                                        <span className="min-w-0 flex-1 break-words">
                                            {record.groups[result.groupIndex]?.name}
                                        </span>
                                        <span>{formatScore(result.total)}</span>
                                    </li>
                                ))}
                            </ol>
                            <p>General transcript, with every participant's name and number:</p>
                            <div className="flex flex-wrap gap-2">
                                {/* Plain links: these are downloads, not pages. */}
                                <a href={`${base}?format=pdf`} download className={BUTTON}>
                                    Download PDF
                                </a>
                                <a href={`${base}?format=csv`} download className={BUTTON}>
                                    Download CSV
                                </a>
                            </div>
                            <p>
                                <Link
                                    href={`/admin/exercises/${id.data}/results/${record.sessionId}/report`}
                                    className="underline"
                                >
                                    Reports for this game
                                </Link>{" "}
                                <span className="text-mist">
                                    (participation, groups, most-missed, categories)
                                </span>
                            </p>
                            <details>
                                <summary className="cursor-pointer py-2">
                                    Individual transcripts ({players.length})
                                </summary>
                                <ul className="max-h-[min(24rem,50vh)] divide-y divide-ink/10 overflow-y-auto pr-1">
                                    {players.map((player) => (
                                        <li
                                            key={player.id}
                                            className="flex items-center gap-3 py-2"
                                        >
                                            <span className="min-w-0 flex-1 break-words">
                                                {player.fullName}
                                                {/* Tells apart two students with one name. */}
                                                <span className="block text-sm text-mist">
                                                    {player.phone}
                                                </span>
                                            </span>
                                            <a
                                                href={`${base}/${player.id}`}
                                                download
                                                aria-label={`Download ${player.fullName}'s transcript`}
                                                className={button("soft", "sm")}
                                            >
                                                PDF
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                            <div className="border-t border-ink/10 pt-3">
                                <DeleteGameButton
                                    when={showTime(record.startedAt)}
                                    remove={deleteGameResults.bind(null, id.data, record.sessionId)}
                                />
                                <p className="mt-1 text-sm text-mist">
                                    For a data request, or when the results are no longer needed.
                                </p>
                            </div>
                        </section>
                    );
                })}
            </div>
        </section>
    );
}
