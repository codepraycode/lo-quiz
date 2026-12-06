import type { PlayerState } from "@lo-quiz/shared";

/** An answer this phone tapped that the console hasn't confirmed. */
export type Unconfirmed = {
    index: number;
    option: number;
    /** unsent: no reply came. */
    status: "sending" | "unsent";
    resent: boolean;
};

/**
 * Whether to send it again, given the first state after a reconnection (spec §4.3):
 * once only, and only if the same question is open and the console has no answer.
 */
export function shouldResend(answer: Unconfirmed | null, state: PlayerState): boolean {
    return (
        answer !== null &&
        !answer.resent &&
        state.screen === "question_open" &&
        state.index === answer.index &&
        state.you.canAnswer &&
        state.you.option === null
    );
}
