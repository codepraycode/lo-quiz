import { ACTION_CARD, ActionArrow, CHIP, Collapsible } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { showDate } from "@/lib/exercises";
import { gamesText } from "@/lib/games";
import { listGames } from "@/lib/session-results";
import { createClient } from "@/lib/supabase/server";
import { showTime } from "@/lib/transcript";
import { UploadForm } from "./UploadForm";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage() {
    await requireAdmin();
    const games = await listGames(await createClient());

    return (
        <>
            <h1 className="font-display text-3xl font-bold tracking-tight">Results</h1>
            <p className="mt-1 text-mist">
                Every game whose results have reached the cloud, newest first. Tap one for its
                scores, reports and transcripts.
            </p>
            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Collapsible title="Games received" hint={games.length} defaultOpen>
                    {games.length === 0 ? (
                        <p className="text-mist">
                            Nothing yet. A laptop sends its results by itself when a game ends and
                            it has internet. If it can't, upload a file from it here.
                        </p>
                    ) : (
                        <ul className="max-h-[min(36rem,65vh)] space-y-3 overflow-y-auto p-1 pr-2">
                            {games.map((game) => (
                                <li key={game.sessionId}>
                                    <Link
                                        href={`/admin/exercises/${game.exerciseId}/results`}
                                        className={ACTION_CARD}
                                    >
                                        <span className="min-w-0 flex-1 space-y-1.5">
                                            <span className="block break-words font-display text-lg font-bold leading-snug">
                                                {game.title}
                                            </span>
                                            <span className="block text-sm text-mist">
                                                Played {showTime(Date.parse(game.startedAt))} ·{" "}
                                                {game.people === 1
                                                    ? "1 participant"
                                                    : `${game.people} participants`}
                                            </span>
                                            <span className="flex flex-wrap items-center gap-2 text-xs">
                                                <span className={CHIP}>
                                                    Exercise of {showDate(game.date)}
                                                </span>
                                                <span className={CHIP}>
                                                    {game.source === "file"
                                                        ? "Uploaded from a file"
                                                        : "Sent by the laptop"}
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
                <Collapsible title="Upload a results file" defaultOpen={games.length === 0}>
                    <div className="space-y-3">
                        <p className="text-mist">
                            If a laptop couldn't send its results, press{" "}
                            <strong>Save as a file</strong> under "Results waiting to be sent" on
                            its host screen. It saves a file called{" "}
                            <code className="rounded bg-sand px-1">lo-quiz-results-….json</code>.
                            Upload it here. On Windows it is in{" "}
                            <code className="break-all rounded bg-sand px-1">
                                %APPDATA%\LoQuiz\results
                            </code>
                            : paste that into File Explorer's address bar.
                        </p>
                        <p className="text-sm text-mist">
                            The file holds names and phone numbers. Delete your copies once it's
                            received.{" "}
                            {games.length > 0 && (
                                <span>{gamesText(games.length)} received so far.</span>
                            )}
                        </p>
                        <UploadForm />
                    </div>
                </Collapsible>
            </div>
        </>
    );
}
