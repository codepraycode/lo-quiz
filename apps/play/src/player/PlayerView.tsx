import type { PlayerState } from "@lo-quiz/shared";
import type { ReactNode } from "react";
import { useSecondsLeft } from "../countdown";
import { strings } from "../strings";
import { JoinForm } from "./JoinForm";
import { Question } from "./Question";
import { ordinal, resultOf } from "./result";

export type PlayerActions = {
    onJoin: (fullName: string, phone: string) => Promise<string | null>;
    onChoose: (groupIndex: number) => void;
    onAnswer: (option: number) => void;
};

type Props = PlayerActions & {
    state: PlayerState;
    clockOffset: number;
    online: boolean;
    sending: number | null;
    problem: string | null;
};

const TONES = { good: "text-mint", bad: "text-coral", plain: "text-white" } as const;

function Message({ title, children }: { title?: string; children?: ReactNode }) {
    return (
        <div className="space-y-3 text-center">
            {title && <h2 className="text-3xl font-bold">{title}</h2>}
            {children}
        </div>
    );
}

function Countdown({ until, clockOffset }: { until: number; clockOffset: number }) {
    return <p className="text-7xl font-bold text-gold">{useSecondsLeft(until, clockOffset)}</p>;
}

/** The group's place, once there is one. */
const place = (group: string | null, position: number | null) =>
    group !== null && position !== null ? strings.place(group, ordinal(position)) : group;

export function PlayerView({ state, online, clockOffset, sending, problem, ...actions }: Props) {
    switch (state.screen) {
        case "waiting":
            return (
                <Message title={strings.notStarted}>
                    <p>{strings.keepOpen}</p>
                </Message>
            );
        case "join":
            return <JoinForm onJoin={actions.onJoin} />;
        case "removed":
            return <Message title={strings.removed} />;
        case "choose_group":
            return (
                <div className="w-full space-y-3">
                    <h2 className="text-xl font-semibold">{strings.chooseGroup}</h2>
                    {!state.canChoose && <p role="status">{strings.chooseLater}</p>}
                    {state.groups.map((group, index) => (
                        <button
                            key={group.name}
                            type="button"
                            disabled={!state.canChoose}
                            onClick={() => actions.onChoose(index)}
                            className="flex w-full justify-between gap-3 rounded-xl bg-white/10 px-4 py-4 text-left text-lg disabled:opacity-50"
                        >
                            <span className="min-w-0 break-words font-semibold">{group.name}</span>
                            <span className="shrink-0 opacity-70">
                                {strings.members(group.members)}
                            </span>
                        </button>
                    ))}
                    {problem && <p role="alert">{problem}</p>}
                </div>
            );
        case "lobby":
            return (
                <Message title={strings.youreIn(state.you.group)}>
                    <p className="text-lg">{state.you.fullName}</p>
                    <p className="opacity-70">{strings.watchTv}</p>
                </Message>
            );
        case "paused":
            return (
                <Message title={strings.paused}>
                    <p className="opacity-70">{state.you.group}</p>
                </Message>
            );
        case "question_ready":
            return (
                <Message title={strings.questionOf(state.index + 1, state.total)}>
                    {state.startsAt !== undefined && (
                        <Countdown until={state.startsAt} clockOffset={clockOffset} />
                    )}
                </Message>
            );
        case "question_open":
            return (
                <Question
                    // A fresh countdown for each question.
                    key={state.index}
                    state={state}
                    online={online}
                    clockOffset={clockOffset}
                    sending={sending}
                    problem={problem}
                    onAnswer={actions.onAnswer}
                />
            );
        case "question_closed": {
            const { text, tone } = resultOf(state);
            return (
                <Message>
                    <p role="status" className={`text-3xl font-bold ${TONES[tone]}`}>
                        {text}
                    </p>
                    <p className="text-lg">{place(state.you.group, state.you.position)}</p>
                </Message>
            );
        }
        case "ended":
            return (
                <Message title={strings.over}>
                    <p className="text-lg">{place(state.you.group, state.you.position)}</p>
                    <p className="opacity-70">{strings.thanks}</p>
                </Message>
            );
    }
}
