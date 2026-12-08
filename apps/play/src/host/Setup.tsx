import { type ExerciseFile, exercisesReplySchema } from "@lo-quiz/shared";
import { useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { CloudExercises } from "./CloudExercises";
import { CloudPanel } from "./CloudPanel";
import { HostAgreement } from "./HostAgreement";
import { OldGamesPanel } from "./OldGamesPanel";
import { OnlinePanel } from "./OnlinePanel";
import { PreflightPanel } from "./PreflightPanel";
import { ResultsPanel } from "./ResultsPanel";
import { BUTTON, PANEL, PRIMARY, type Run } from "./ui";
import { WifiName } from "./WifiName";

type Props = {
    send: (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
    run: Run;
    busy: boolean;
};

/** Before there is a game: pick an exercise and open the lobby. */
export function Setup({ send, run, busy }: Props) {
    const [exercises, setExercises] = useState<ExerciseFile[] | null>(null);
    const [wifiName, setWifiName] = useState("");
    const [wifiQr, setWifiQr] = useState(false);
    const [stamp, setStamp] = useState(0);
    const [seen, setSeen] = useState(0);
    const [agreed, setAgreed] = useState(false);
    const text = strings.dashboard;

    const load = useCallback(async () => {
        const reply = exercisesReplySchema.safeParse(await send("host:exercises"));
        if (!reply.success || !reply.data.ok) return;
        setExercises(reply.data.exercises);
        setWifiName(reply.data.wifiName);
        setWifiQr(reply.data.wifiQr);
    }, [send]);

    useEffect(() => {
        load();
    }, [load]);

    /** Everything that might have changed, both here and in the cloud. */
    const refresh = useCallback(() => {
        load();
        setStamp((n) => n + 1);
    }, [load]);

    const listed = useCallback(() => {
        load();
        setSeen((n) => n + 1);
    }, [load]);

    return (
        <div className="mx-auto grid w-full items-start gap-4 lg:grid-cols-2 xl:gap-6">
            <div className="space-y-4">
                <PreflightPanel send={send} />
                <section className={PANEL}>
                    {exercises !== null && (
                        <WifiName
                            key={wifiName}
                            saved={wifiName}
                            hasQr={wifiQr}
                            // Reads back what the console kept.
                            run={async (event, payload) => {
                                const done = await run(event, payload);
                                if (done) await load();
                                return done;
                            }}
                        />
                    )}
                </section>
                <section className={`${PANEL} space-y-3`}>
                    <div className="flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold">{text.chooseExercise}</h2>
                        <button type="button" className={BUTTON} onClick={refresh}>
                            {text.refresh}
                        </button>
                    </div>
                    {exercises?.length === 0 && (
                        <p className="text-mist">
                            {text.noExercises} {text.noExercisesHelp}
                        </p>
                    )}
                    <HostAgreement agreed={agreed} onChange={setAgreed} />
                    <ul className="space-y-2">
                        {exercises?.map((exercise) => (
                            <li
                                key={`${exercise.downloaded}:${exercise.file}`}
                                className="flex items-center justify-between gap-3 rounded-xl border border-ink/[0.07] bg-sand p-3"
                            >
                                <div className="min-w-0 break-words">
                                    {"problem" in exercise ? (
                                        <>
                                            <p className="font-semibold">{exercise.file}</p>
                                            <p className="text-sm text-emberink">
                                                {exercise.problem}
                                            </p>
                                        </>
                                    ) : (
                                        <>
                                            <p className="font-semibold">{exercise.title}</p>
                                            <p className="text-sm text-mist">
                                                {exercise.date} ·{" "}
                                                {text.questions(exercise.questionCount)}
                                            </p>
                                            {exercise.blocked && (
                                                <p className="text-sm text-emberink">
                                                    {exercise.blocked}
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                                {!("problem" in exercise) && !exercise.blocked && (
                                    <button
                                        type="button"
                                        className={`${PRIMARY} shrink-0`}
                                        disabled={busy || !agreed}
                                        // Default settings: they are changed in the lobby, where the
                                        // exercise's group limits are known.
                                        onClick={() =>
                                            run("host:openLobby", {
                                                file: exercise.file,
                                                downloaded: exercise.downloaded,
                                                settings: {},
                                            })
                                        }
                                    >
                                        {text.openLobby}
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
                <ResultsPanel send={send} />
            </div>
            <div className="space-y-4">
                <CloudExercises send={send} stamp={stamp} onListed={listed} />
                <CloudPanel send={send} seen={seen} onChange={refresh} />
                <OnlinePanel send={send} />
                <OldGamesPanel send={send} />
            </div>
        </div>
    );
}
