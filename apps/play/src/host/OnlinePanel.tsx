import { onlineReplySchema } from "@lo-quiz/shared";
import { useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, PANEL } from "./ui";

type Send = (event: string, payload?: object, waitMs?: number) => Promise<unknown>;

// Longer than the console waits for the tunnel.
const WAIT_MS = 40_000;

/** Lets people outside the room join, with one button. Shown on the laptop only. */
export function OnlinePanel({ send }: { send: Send }) {
    // null until the console answers, which it does only to the laptop itself.
    const [url, setUrl] = useState<string | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const text = strings.dashboard;

    const ask = useCallback(
        async (payload: { on?: boolean }) => {
            const reply = onlineReplySchema.safeParse(await send("host:online", payload, WAIT_MS));
            if (!reply.success || !reply.data.ok) return;
            setUrl(reply.data.onlineUrl);
            setProblem(reply.data.problem);
        },
        [send],
    );

    useEffect(() => {
        ask({});
    }, [ask]);

    async function turn(on: boolean) {
        setBusy(true);
        await ask({ on });
        setBusy(false);
    }

    if (url === null) return null;
    return (
        <section className={`${PANEL} space-y-3`}>
            <h2 className="font-display text-lg font-bold">{text.online}</h2>
            <p className="break-all text-sm text-mist">
                {url ? text.onlineOn(url) : text.onlineOff}
            </p>
            <button type="button" className={BUTTON} disabled={busy} onClick={() => turn(!url)}>
                {busy ? text.onlineStarting : url ? text.onlineStop : text.onlineStart}
            </button>
            {problem && (
                <p role="alert" className="text-emberink">
                    {problem}
                </p>
            )}
        </section>
    );
}
