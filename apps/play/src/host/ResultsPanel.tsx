import { type ResultsReply, resultsReplySchema, saveResultsReplySchema } from "@lo-quiz/shared";
import { useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, PANEL } from "./ui";

type Send = (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
type Results = Extract<ResultsReply, { ok: true }>;

// The console may be waiting on a slow cloud.
const SEND_WAIT_MS = 60_000;
// Asks the laptop only, so retries made by the console show up.
const POLL_MS = 5_000;

type Props = {
    send: Send;
    /** Changes when the game does. */
    stamp?: unknown;
};

/** Results that haven't reached the cloud yet. Names and scores of people are never shown. */
export function ResultsPanel({ send, stamp }: Props) {
    const [results, setResults] = useState<Results | null>(null);
    const [busy, setBusy] = useState(false);
    const [saved, setSaved] = useState<string | null>(null);

    const read = useCallback((reply: unknown) => {
        const parsed = resultsReplySchema.safeParse(reply);
        if (parsed.success && parsed.data.ok) setResults(parsed.data);
    }, []);

    // biome-ignore lint/correctness/useExhaustiveDependencies: `stamp` asks again.
    useEffect(() => {
        const ask = () => send("host:results").then(read);
        ask();
        const timer = setInterval(ask, POLL_MS);
        return () => clearInterval(timer);
    }, [send, read, stamp]);

    async function sendNow() {
        setBusy(true);
        read(await send("host:sendResults", {}, SEND_WAIT_MS));
        setBusy(false);
    }

    async function save(sessionId: string) {
        const reply = saveResultsReplySchema.safeParse(
            await send("host:saveResults", { sessionId }),
        );
        const path = reply.success && reply.data.ok ? reply.data.path : null;
        setSaved(path ? strings.dashboard.savedAt(path) : strings.dashboard.notSaved);
    }

    if (!results) return null;
    return <ResultsView {...{ results, busy, saved, sendNow, save }} />;
}

type ViewProps = {
    results: Results;
    busy: boolean;
    saved: string | null;
    sendNow: () => void;
    save: (sessionId: string) => void;
};

export function ResultsView({ results, busy, saved, sendNow, save }: ViewProps) {
    const text = strings.dashboard;
    if (results.waiting.length === 0) {
        return results.sent ? <p className={PANEL}>{text.resultsSent}</p> : null;
    }
    return (
        <section className={`${PANEL} space-y-3`}>
            <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">{text.resultsWaiting}</h2>
                <button type="button" className={BUTTON} disabled={busy} onClick={sendNow}>
                    {busy ? text.sending : text.sendNow}
                </button>
            </div>
            <ul className="space-y-2">
                {results.waiting.map((game) => (
                    <li
                        key={game.sessionId}
                        className="space-y-2 rounded-xl border border-ink/[0.07] bg-sand p-3"
                    >
                        <p className="break-words font-semibold">
                            {game.title} <span className="font-normal text-mist">{game.date}</span>
                        </p>
                        {game.problem && (
                            <p
                                className={`text-sm ${game.refused ? "text-emberink" : "text-mist"}`}
                            >
                                {game.refused ? `${text.refused} ` : ""}
                                {game.problem}
                            </p>
                        )}
                        <button
                            type="button"
                            className={BUTTON}
                            onClick={() => save(game.sessionId)}
                        >
                            {text.saveFile}
                        </button>
                    </li>
                ))}
            </ul>
            <p className="text-sm text-mist">
                {results.waiting.every((game) => game.refused)
                    ? text.refusedKept
                    : text.resultsKept}
            </p>
            {saved && (
                <p role="status" className="break-all text-goldink">
                    {saved}
                </p>
            )}
        </section>
    );
}
