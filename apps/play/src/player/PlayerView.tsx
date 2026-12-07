import type { PlayerState } from "@lo-quiz/shared";
import { CARD, CHIP, NOTICE_BAD } from "@lo-quiz/ui";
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

const TONES = {
    good: { text: "text-leafink", ring: "border-leaf/40 bg-leaf/10 text-leafink" },
    bad: { text: "text-emberink", ring: "border-ember/40 bg-ember/10 text-emberink" },
    plain: { text: "text-ink", ring: "border-gold/40 bg-gold/10 text-goldink" },
} as const;

type Tone = keyof typeof TONES;

/** A round badge above a message: a tick, a cross, or a slow pulse for "wait". */
function Badge({ tone, children }: { tone: Tone; children?: ReactNode }) {
    return (
        <div
            aria-hidden="true"
            className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full border text-4xl font-bold ${TONES[tone].ring}`}
        >
            {children ?? <span className="h-3 w-3 animate-pulse-dot rounded-full bg-current" />}
        </div>
    );
}

function Message({
    title,
    tone = "plain",
    badge,
    children,
}: {
    title?: string;
    tone?: Tone;
    badge?: ReactNode | false;
    children?: ReactNode;
}) {
    return (
        <div className="animate-rise space-y-4 text-center">
            {badge !== false && <Badge tone={tone}>{badge}</Badge>}
            {title && <h2 className="font-display text-3xl font-bold leading-tight">{title}</h2>}
            {children}
        </div>
    );
}

function Countdown({ until, clockOffset }: { until: number; clockOffset: number }) {
    return (
        <p className="mx-auto flex h-36 w-36 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-7xl font-bold tabular-nums text-goldink">
            {useSecondsLeft(until, clockOffset)}
        </p>
    );
}

/** The group's place, once there is one. */
const place = (group: string | null, position: number | null) =>
    group !== null && position !== null ? strings.place(group, ordinal(position)) : group;

export function PlayerView({ state, online, clockOffset, sending, problem, ...actions }: Props) {
    switch (state.screen) {
        case "waiting":
            return (
                <Message title={strings.notStarted}>
                    <p className="text-mist">{strings.keepOpen}</p>
                </Message>
            );
        case "join":
            return <JoinForm onJoin={actions.onJoin} />;
        case "removed":
            return <Message title={strings.removed} tone="bad" badge="✕" />;
        case "choose_group":
            return (
                <div className="w-full animate-rise space-y-3">
                    <h2 className="font-display text-2xl font-bold">{strings.chooseGroup}</h2>
                    {!state.canChoose && (
                        <p role="status" className="text-mist">
                            {strings.chooseLater}
                        </p>
                    )}
                    {state.groups.map((group, index) => (
                        <button
                            key={group.name}
                            type="button"
                            disabled={!state.canChoose}
                            onClick={() => actions.onChoose(index)}
                            className={`${CARD} flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-lg transition enabled:hover:border-gold/50 enabled:active:translate-y-px disabled:opacity-50`}
                        >
                            <span className="min-w-0 break-words font-semibold">{group.name}</span>
                            <span className={CHIP}>{strings.members(group.members)}</span>
                        </button>
                    ))}
                    {problem && (
                        <p role="alert" className={NOTICE_BAD}>
                            {problem}
                        </p>
                    )}
                </div>
            );
        case "lobby":
            return (
                <Message title={strings.youreIn(state.you.group)} tone="good" badge="✓">
                    <p className="text-lg">{state.you.fullName}</p>
                    <p className="text-mist">{strings.watchTv}</p>
                </Message>
            );
        case "paused":
            return (
                <Message title={strings.paused}>
                    <p className="text-mist">{state.you.group}</p>
                </Message>
            );
        case "question_ready":
            return (
                <Message title={strings.questionOf(state.index + 1, state.total)} badge={false}>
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
                <Message tone={tone} badge={tone === "good" ? "✓" : tone === "bad" ? "✕" : "–"}>
                    <p
                        role="status"
                        className={`font-display text-3xl font-bold ${TONES[tone].text}`}
                    >
                        {text}
                    </p>
                    <p className="text-lg text-mist">
                        {place(state.you.group, state.you.position)}
                    </p>
                </Message>
            );
        }
        case "ended":
            return (
                <Message title={strings.over} tone="good" badge="★">
                    <p className="text-lg">{place(state.you.group, state.you.position)}</p>
                    <p className="text-mist">{strings.thanks}</p>
                </Message>
            );
    }
}
