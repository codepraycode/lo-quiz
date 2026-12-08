import { onlineReplySchema } from "@lo-quiz/shared";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, FIELD, PANEL } from "./ui";

type Send = (event: string, payload?: object, waitMs?: number) => Promise<unknown>;

/** Lets students outside the room join, through a link the host starts. Laptop only. */
export function OnlinePanel({ send }: { send: Send }) {
    // null until the console answers, which it does only to the laptop itself.
    const [saved, setSaved] = useState<string | null>(null);
    const [typed, setTyped] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const text = strings.dashboard;

    const ask = useCallback(
        async (payload: { onlineUrl?: string }) => {
            const reply = onlineReplySchema.safeParse(await send("host:online", payload, 12_000));
            if (!reply.success || !reply.data.ok) return null;
            setSaved(reply.data.onlineUrl);
            setProblem(reply.data.problem);
            return reply.data;
        },
        [send],
    );

    useEffect(() => {
        ask({});
    }, [ask]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        const reply = await ask({ onlineUrl: typed });
        setBusy(false);
        if (reply && !reply.problem) setTyped("");
    }

    if (saved === null) return null;
    return (
        <section className={PANEL}>
            <details>
                <summary className="cursor-pointer font-display text-lg font-bold">
                    {text.online}
                    <span className="block break-all text-sm font-normal text-mist">
                        {saved ? text.onlineOn(saved) : text.onlineOff}
                    </span>
                </summary>
                <form className="space-y-3 pt-3" onSubmit={submit}>
                    <p className="text-sm text-mist">{text.onlineHelp}</p>
                    <label className="block space-y-1">
                        <span className="text-sm text-mist">{text.onlineAddress}</span>
                        <input
                            className={FIELD}
                            name="onlineUrl"
                            type="url"
                            autoComplete="off"
                            maxLength={200}
                            value={typed}
                            onChange={(e) => setTyped(e.target.value)}
                        />
                    </label>
                    <div className="flex gap-2">
                        <button type="submit" className={BUTTON} disabled={busy || !typed.trim()}>
                            {busy ? text.checking : text.save}
                        </button>
                        {saved && (
                            <button
                                type="button"
                                className={BUTTON}
                                onClick={() => ask({ onlineUrl: "" })}
                            >
                                {text.onlineStop}
                            </button>
                        )}
                    </div>
                    {problem && (
                        <p role="alert" className="text-emberink">
                            {problem}
                        </p>
                    )}
                </form>
            </details>
        </section>
    );
}
