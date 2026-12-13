import {
    type PlayerState,
    playerStateSchema,
    registerReplySchema,
    replySchema,
} from "@lo-quiz/shared";
import { Wordmark } from "@lo-quiz/ui";
import { useRef, useState } from "react";
import { SignalBars } from "../components/SignalBars";
import { Logos } from "../Logos";
import { PlayerView } from "../player/PlayerView";
import { shouldResend, type Unconfirmed } from "../player/resend";
import { readToken, saveToken } from "../player/token";
import { strings } from "../strings";
import { useChannel } from "../useChannel";
import { useSignal } from "../useSignal";
import { useWakeLock } from "../useWakeLock";

const errorText = (code: string) =>
    (strings.errors as Record<string, string>)[code] ?? strings.errors.other;

export function Player() {
    useWakeLock();
    // The answer waiting to be confirmed. A ref too: reconnecting reads it outside a render.
    const [unconfirmed, setUnconfirmed] = useState<Unconfirmed | null>(null);
    const unconfirmedRef = useRef(unconfirmed);
    const remember = (answer: Unconfirmed | null) => {
        unconfirmedRef.current = answer;
        setUnconfirmed(answer);
    };
    // Any complaint, tied to the screen it was about.
    const [problem, setProblem] = useState<{ screen: string; text: string } | null>(null);

    const { state, connected, refused, clockOffset, send } = useChannel(
        "/play",
        playerStateSchema,
        () => ({ sessionToken: readToken() }),
        reconnected,
    );

    const signal = useSignal(send, connected);

    const whereIs = (s: PlayerState | null) =>
        s?.screen === "question_open" ? `question ${s.index}` : (s?.screen ?? "");
    const where = whereIs(state);
    const complain = (code: string, screen = where) =>
        setProblem({ screen, text: errorText(code) });

    function reconnected(fresh: PlayerState) {
        const sessionToken = readToken();
        if (sessionToken) send("player:resume", { sessionToken });

        const answer = unconfirmedRef.current;
        if (answer && shouldResend(answer, fresh)) submit({ ...answer, resent: true });
        else remember(null);
    }

    async function submit(answer: Unconfirmed) {
        const { index, option } = answer;
        remember({ ...answer, status: "sending" });
        setProblem(null);

        const reply = replySchema.safeParse(
            await send("answer:submit", { questionIndex: index, option }),
        );
        // A later tap or reconnection has taken over.
        const latest = unconfirmedRef.current;
        if (latest?.index !== index || latest.resent !== answer.resent) return;

        // `duplicate` means an earlier copy arrived: the student is locked in.
        if (reply.success && (reply.data.ok || reply.data.code === "duplicate")) return;
        if (reply.success && !reply.data.ok) {
            remember(null);
            return complain(reply.data.code, `question ${index}`);
        }
        remember({ ...latest, status: "unsent" });
        complain("no_reply", `question ${index}`);
    }

    function answer(option: number) {
        if (state?.screen !== "question_open") return;
        // Android only: a small buzz to say the tap landed.
        navigator.vibrate?.(40);
        submit({ index: state.index, option, status: "sending", resent: false });
    }

    async function join(fullName: string, phone: string) {
        const reply = registerReplySchema.safeParse(
            await send("player:register", { fullName, phone }),
        );
        if (!reply.success) return strings.errors.no_reply;
        if (!reply.data.ok) return errorText(reply.data.code);
        saveToken(reply.data.sessionToken);
        return null;
    }

    async function choose(groupIndex: number) {
        const reply = replySchema.safeParse(await send("group:choose", { groupIndex }));
        if (!reply.success) complain("no_reply");
        else if (!reply.data.ok) complain(reply.data.code);
    }

    // While offline the tap stays on screen. Once back online, a failed one may be tapped again.
    const waiting =
        state?.screen === "question_open" &&
        unconfirmed?.index === state.index &&
        (unconfirmed.status === "sending" || !connected)
            ? unconfirmed.option
            : null;

    return (
        <main className="min-h-screen bg-wash bg-fixed">
            {state !== null && !connected && (
                <p
                    role="status"
                    className="fixed inset-x-0 top-0 z-10 bg-gold py-2 text-center text-sm font-bold text-ink shadow-raised"
                >
                    {strings.reconnecting}
                </p>
            )}
            <header className="bg-dawn px-4 pb-5 pt-4 text-white">
                <div className="mx-auto flex max-w-md items-center justify-between gap-3">
                    <Wordmark className="text-xl" />
                    <Logos size="sm" />
                </div>
                <div className="mx-auto flex max-w-md justify-end pt-2">
                    <SignalBars level={signal} label={strings.signalLabel} />
                </div>
            </header>
            <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-md flex-col px-4 pb-8">
                <div className="flex w-full flex-1 flex-col justify-center py-6">
                    {refused === "protocol_mismatch" ? (
                        <p className="text-center text-lg">{strings.outdated}</p>
                    ) : state === null ? (
                        <p className="text-center text-mist">{strings.connecting}</p>
                    ) : (
                        <PlayerView
                            state={state}
                            online={connected}
                            clockOffset={clockOffset}
                            sending={waiting}
                            problem={connected && problem?.screen === where ? problem.text : null}
                            onJoin={join}
                            onChoose={choose}
                            onAnswer={answer}
                        />
                    )}
                </div>
            </div>
        </main>
    );
}
