import { hostStateSchema, replySchema } from "@lo-quiz/shared";
import { useEffect, useState } from "react";
import { strings } from "../strings";
import { useChannel } from "../useChannel";
import { DashboardView } from "./DashboardView";
import { savePin } from "./pin-store";
import { ResultsPanel } from "./ResultsPanel";
import { Setup } from "./Setup";
import { BUTTON } from "./ui";

/** Refusals that mean this PIN no longer gets in. */
const SIGNED_OUT = ["bad_pin", "locked_out", "pin_not_set", "signed_out"];

type Props = { pin: string; onSignOut: (why: string | null) => void };

export function Dashboard({ pin, onSignOut }: Props) {
    const { state, connected, refused, clockOffset, send } = useChannel(
        "/host",
        hostStateSchema,
        () => ({ pin }),
        // Only a PIN that worked is remembered.
        () => savePin(pin),
    );
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const text = strings.dashboard;

    useEffect(() => {
        if (refused && SIGNED_OUT.includes(refused)) onSignOut(refused);
    }, [refused, onSignOut]);

    async function run(event: string, payload?: object) {
        setBusy(true);
        setProblem(null);
        const reply = replySchema.safeParse(await send(event, payload));
        setBusy(false);
        if (reply.success && reply.data.ok) return true;
        const code = reply.success && !reply.data.ok ? reply.data.code : "no_reply";
        setProblem((text.errors as Record<string, string>)[code] ?? strings.errors.other);
        return false;
    }

    const notice =
        refused === "protocol_mismatch"
            ? strings.outdated
            : state === null
              ? strings.connecting
              : !connected
                ? strings.reconnecting
                : problem;

    return (
        <main className="mx-auto min-h-screen max-w-6xl space-y-4 p-4 font-body">
            <header className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-2xl font-bold">
                    Lo<span className="text-gold">!</span> Quiz · {text.title}
                </h1>
                <div className="flex gap-2">
                    <a className={BUTTON} href="/tv" target="_blank" rel="noreferrer">
                        {text.openTv}
                    </a>
                    <button type="button" className={BUTTON} onClick={() => onSignOut(null)}>
                        {text.signOut}
                    </button>
                </div>
            </header>
            {notice && (
                <p role="alert" className="rounded-lg bg-gold px-4 py-2 font-semibold text-night">
                    {notice}
                </p>
            )}
            {state?.screen === "waiting" && <Setup send={send} run={run} busy={busy} />}
            {state?.screen === "ended" && <ResultsPanel send={send} stamp={state} />}
            {state && state.screen !== "waiting" && (
                <DashboardView
                    state={state}
                    clockOffset={clockOffset}
                    busy={busy || !connected}
                    run={run}
                />
            )}
        </main>
    );
}
