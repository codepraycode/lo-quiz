import { hostStateSchema, replySchema } from "@lo-quiz/shared";
import { EYEBROW_ON_STAGE, NOTICE_WARN, Wordmark } from "@lo-quiz/ui";
import { useEffect, useState } from "react";
import { Logos } from "../Logos";
import { strings } from "../strings";
import { useChannel } from "../useChannel";
import { DashboardView } from "./DashboardView";
import { InternetBars } from "./InternetBars";
import { OnlinePanel } from "./OnlinePanel";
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

    const [stopped, setStopped] = useState(false);
    async function quit() {
        if (!window.confirm(text.quitAsk)) return;
        if (await run("host:quit")) setStopped(true);
    }

    const notice = stopped
        ? text.stopped
        : refused === "protocol_mismatch"
          ? strings.outdated
          : state === null
            ? strings.connecting
            : !connected
              ? strings.reconnecting
              : problem;

    return (
        <main className="min-h-screen bg-wash bg-fixed font-body">
            <div className="mx-auto w-full max-w-[110rem] space-y-5 p-4 sm:px-6 lg:px-8">
                <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-dawn px-5 py-4 text-white shadow-card">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <Logos size="sm" />
                        <h1 className="flex items-baseline gap-3">
                            <Wordmark className="text-2xl" />
                            <span className={EYEBROW_ON_STAGE}>{text.title}</span>
                        </h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {connected && <InternetBars send={send} />}
                        <a className={BUTTON} href="/tv" target="_blank" rel="noreferrer">
                            {text.openTv}
                        </a>
                        <button type="button" className={BUTTON} onClick={() => onSignOut(null)}>
                            {text.signOut}
                        </button>
                        {/* The program may have opened with no window, so this is its off switch. */}
                        {state?.screen === "waiting" && !stopped && (
                            <button type="button" className={BUTTON} onClick={quit} disabled={busy}>
                                {text.quit}
                            </button>
                        )}
                    </div>
                    <p className="w-full text-sm text-white/75">{text.tvFullscreenHint}</p>
                </header>
                {notice && (
                    <p role="alert" className={`${NOTICE_WARN} font-semibold`}>
                        {notice}
                    </p>
                )}
                {state?.screen === "waiting" && <Setup send={send} run={run} busy={busy} />}
                {connected && state && state.screen !== "ended" && <OnlinePanel send={send} />}
                {state?.screen === "ended" && <ResultsPanel send={send} stamp={state} />}
                {state && state.screen !== "waiting" && (
                    <DashboardView
                        state={state}
                        clockOffset={clockOffset}
                        busy={busy || !connected}
                        run={run}
                    />
                )}
            </div>
        </main>
    );
}
