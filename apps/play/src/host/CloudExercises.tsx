import {
    type CloudExercisesReply,
    cloudExercisesReplySchema,
    downloadReplySchema,
} from "@lo-quiz/shared";
import { useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, PANEL } from "./ui";

type Send = (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
type List = Extract<CloudExercisesReply, { ok: true }>;

// A cloud that has been asleep, then a download with pictures.
const LIST_WAIT_MS = 35_000;
const DOWNLOAD_WAIT_MS = 120_000;

type Props = {
    send: Send;
    /** Changes when the list should be asked for again. */
    stamp: number;
    /** After each list: what is on the laptop, and what the cloud allows, may be different. */
    onListed: () => void;
};

/** What the cloud has ready. Nothing is shown on a laptop that may not use it. */
export function CloudExercises({ send, stamp, onListed }: Props) {
    const [list, setList] = useState<List | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [problems, setProblems] = useState<string[]>([]);

    const load = useCallback(async () => {
        const reply = cloudExercisesReplySchema.safeParse(
            await send("host:cloudExercises", {}, LIST_WAIT_MS),
        );
        if (reply.success && reply.data.ok) setList(reply.data);
        onListed();
    }, [send, onListed]);

    // biome-ignore lint/correctness/useExhaustiveDependencies: `stamp` asks for a fresh list.
    useEffect(() => {
        load();
    }, [load, stamp]);

    async function download(exerciseId: string) {
        setBusy(exerciseId);
        setProblems([]);
        const reply = downloadReplySchema.safeParse(
            await send("host:download", { exerciseId }, DOWNLOAD_WAIT_MS),
        );
        setProblems(
            reply.success && reply.data.ok
                ? reply.data.problems
                : [strings.dashboard.errors.no_reply],
        );
        await load();
        setBusy(null);
    }

    if (!list?.usable) return null;
    return <CloudList {...{ list, busy, problems, download }} />;
}

type ViewProps = {
    list: List;
    busy: string | null;
    problems: string[];
    download: (id: string) => void;
};

export function CloudList({ list, busy, problems, download }: ViewProps) {
    const text = strings.dashboard;
    const all = [...list.problems, ...problems];
    return (
        <section className={`${PANEL} space-y-3`}>
            <h2 className="font-display text-lg font-bold">{text.fromCloud}</h2>
            {list.exercises.length === 0 && list.problems.length === 0 && (
                <p className="text-mist">{text.nothingReady}</p>
            )}
            <ul className="space-y-2">
                {list.exercises.map((exercise) => {
                    const saved = exercise.downloadedVersion;
                    const current = saved === exercise.packageVersion;
                    const label = saved === null ? text.download : text.update;
                    return (
                        <li
                            key={exercise.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.04] p-3"
                        >
                            <div className="min-w-0 break-words">
                                <p className="font-semibold">{exercise.title}</p>
                                <p className="text-sm text-mist">
                                    {exercise.date} · {text.questions(exercise.questionCount)}
                                </p>
                                {saved !== null && !current && (
                                    <p className="text-sm text-gold">{text.changed}</p>
                                )}
                            </div>
                            {current ? (
                                <span className="shrink-0 text-sm text-mist">
                                    {text.downloaded}
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    className={`${BUTTON} shrink-0`}
                                    disabled={busy !== null}
                                    onClick={() => download(exercise.id)}
                                >
                                    {busy === exercise.id ? text.downloading : label}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
            {all.map((problem) => (
                <p key={problem} role="alert" className="text-coral">
                    {problem}
                </p>
            ))}
        </section>
    );
}
