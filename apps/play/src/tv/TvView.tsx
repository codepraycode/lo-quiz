import type { TvState } from "@lo-quiz/shared";
import type { ReactNode } from "react";
import { useSecondsLeft } from "../countdown";
import { strings } from "../strings";
import { Ended } from "./Ended";
import { Lobby } from "./Lobby";
import { ClosedQuestion, OpenQuestion } from "./Question";

function Centre({ children }: { children: ReactNode }) {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-8 text-center">
            {children}
        </div>
    );
}

function Countdown({ until, clockOffset }: { until: number; clockOffset: number }) {
    return (
        <p className="font-display text-[20rem] font-bold leading-none text-gold">
            {useSecondsLeft(until, clockOffset)}
        </p>
    );
}

function Body({ state, clockOffset }: { state: TvState; clockOffset: number }) {
    switch (state.screen) {
        case "waiting":
            return (
                <Centre>
                    <h1 className="font-display text-9xl font-bold">
                        Lo<span className="text-gold">!</span> Quiz
                    </h1>
                    <p className="text-[48px] opacity-80">{strings.notStarted}</p>
                </Centre>
            );
        case "lobby":
            return <Lobby state={state} />;
        case "question_ready":
            return (
                <Centre>
                    <h1 className="font-display text-7xl font-bold">
                        {strings.questionOf(state.index + 1, state.total)}
                    </h1>
                    {state.startsAt !== undefined && (
                        <Countdown until={state.startsAt} clockOffset={clockOffset} />
                    )}
                </Centre>
            );
        case "question_open":
            return <OpenQuestion key={state.index} state={state} clockOffset={clockOffset} />;
        case "question_closed":
            return <ClosedQuestion state={state} />;
        case "ended":
            return <Ended state={state} />;
    }
}

export function TvView({ state, clockOffset }: { state: TvState; clockOffset: number }) {
    return (
        <>
            <Body state={state} clockOffset={clockOffset} />
            {"paused" in state && state.paused && (
                <p className="absolute inset-x-0 top-0 bg-gold text-center text-[32px] font-bold leading-[44px] text-night">
                    {strings.paused}
                </p>
            )}
        </>
    );
}
