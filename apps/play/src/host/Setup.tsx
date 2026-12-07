import { type ExerciseFile, exercisesReplySchema } from "@lo-quiz/shared";
import { useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { CloudPanel } from "./CloudPanel";
import { BUTTON, PANEL, PRIMARY, type Run } from "./ui";
import { WifiName } from "./WifiName";

type Props = {
    send: (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
    run: Run;
    busy: boolean;
};

/** Before there is a game: pick an exercise file and open the lobby. */
export function Setup({ send, run, busy }: Props) {
    const [exercises, setExercises] = useState<ExerciseFile[] | null>(null);
    const [wifiName, setWifiName] = useState("");
    const text = strings.dashboard;

    const load = useCallback(async () => {
        const reply = exercisesReplySchema.safeParse(await send("host:exercises"));
        if (!reply.success || !reply.data.ok) return;
        setExercises(reply.data.exercises);
        setWifiName(reply.data.wifiName);
    }, [send]);

    useEffect(() => {
        load();
    }, [load]);

    return (
        <div className="mx-auto w-full max-w-xl space-y-4">
            <section className={PANEL}>
                {exercises !== null && <WifiName key={wifiName} saved={wifiName} run={run} />}
            </section>
            <section className={`${PANEL} space-y-3`}>
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">{text.chooseExercise}</h2>
                    <button type="button" className={BUTTON} onClick={load}>
                        {text.refresh}
                    </button>
                </div>
                {exercises?.length === 0 && <p className="opacity-70">{text.noExercises}</p>}
                <ul className="space-y-2">
                    {exercises?.map((exercise) => (
                        <li
                            key={exercise.file}
                            className="flex items-center justify-between gap-3 rounded-lg bg-white/5 p-3"
                        >
                            <div className="min-w-0 break-words">
                                {"problem" in exercise ? (
                                    <>
                                        <p className="font-semibold">{exercise.file}</p>
                                        <p className="text-sm text-coral">{exercise.problem}</p>
                                    </>
                                ) : (
                                    <>
                                        <p className="font-semibold">{exercise.title}</p>
                                        <p className="text-sm opacity-70">
                                            {exercise.date} ·{" "}
                                            {text.questions(exercise.questionCount)}
                                        </p>
                                    </>
                                )}
                            </div>
                            {!("problem" in exercise) && (
                                <button
                                    type="button"
                                    className={`${PRIMARY} shrink-0`}
                                    disabled={busy}
                                    // Default settings: they are changed in the lobby, where the
                                    // exercise's group limits are known.
                                    onClick={() =>
                                        run("host:openLobby", { file: exercise.file, settings: {} })
                                    }
                                >
                                    {text.openLobby}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            </section>
            <CloudPanel send={send} />
        </div>
    );
}
