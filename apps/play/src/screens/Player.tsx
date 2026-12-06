import { playerStateSchema, registerReplySchema, replySchema } from "@lo-quiz/shared";
import { useState } from "react";
import { PlayerView } from "../player/PlayerView";
import { readToken, saveToken } from "../player/token";
import { strings } from "../strings";
import { useChannel } from "../useChannel";
import { useWakeLock } from "../useWakeLock";

const errorText = (code: string) =>
    (strings.errors as Record<string, string>)[code] ?? strings.errors.other;

export function Player() {
    useWakeLock();
    const { state, refused, clockOffset, send } = useChannel("/play", playerStateSchema, () => ({
        sessionToken: readToken(),
    }));
    // The answer on its way, and any complaint, each tied to the question it was for.
    const [sending, setSending] = useState<{ index: number; option: number } | null>(null);
    const [problem, setProblem] = useState<{ screen: string; text: string } | null>(null);

    const where =
        state?.screen === "question_open" ? `question ${state.index}` : (state?.screen ?? "");
    const complain = (code: string) => setProblem({ screen: where, text: errorText(code) });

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

    async function answer(option: number) {
        if (state?.screen !== "question_open") return;
        const { index } = state;
        setSending({ index, option });
        setProblem(null);
        // Android only: a small buzz to say the tap landed.
        navigator.vibrate?.(40);

        const reply = replySchema.safeParse(
            await send("answer:submit", { questionIndex: index, option }),
        );
        // `duplicate` means an earlier copy arrived: the student is locked in.
        if (reply.success && (reply.data.ok || reply.data.code === "duplicate")) return;
        setSending(null);
        complain(reply.success && !reply.data.ok ? reply.data.code : "no_reply");
    }

    return (
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center gap-6 p-4">
            <h1 className="font-display text-2xl font-bold">
                Lo<span className="text-gold">!</span> Quiz
            </h1>
            <div className="flex w-full flex-1 flex-col items-center justify-center">
                {refused === "protocol_mismatch" ? (
                    <p className="text-lg">{strings.outdated}</p>
                ) : state === null ? (
                    <p className="opacity-70">{strings.connecting}</p>
                ) : (
                    <PlayerView
                        state={state}
                        clockOffset={clockOffset}
                        sending={
                            state.screen === "question_open" && sending?.index === state.index
                                ? sending.option
                                : null
                        }
                        problem={problem?.screen === where ? problem.text : null}
                        onJoin={join}
                        onChoose={choose}
                        onAnswer={answer}
                    />
                )}
            </div>
        </main>
    );
}
