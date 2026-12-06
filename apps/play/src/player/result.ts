import type { PlayerState } from "@lo-quiz/shared";
import { strings } from "../strings";

type Closed = Extract<PlayerState, { screen: "question_closed" }>;

/** What the phone says about the student's own answer (spec §2.8). */
export function resultOf({ skipped, you }: Closed): {
    text: string;
    tone: "good" | "bad" | "plain";
} {
    if (skipped) return { text: strings.skipped, tone: "plain" };
    if (!you.eligible) return { text: strings.nextQuestion, tone: "plain" };
    // `correct` is only there when the host chose to reveal it, and never for a poll.
    if (you.correct === true) return { text: strings.correct, tone: "good" };
    if (you.correct === false) {
        return { text: you.answered ? strings.wrong : strings.noAnswer, tone: "bad" };
    }
    return { text: you.answered ? strings.received : strings.noAnswer, tone: "plain" };
}

/** 1st, 2nd, 3rd, 4th … 11th … 21st. */
export function ordinal(n: number): string {
    const teens = n % 100 >= 11 && n % 100 <= 13;
    const suffix = teens ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
    return `${n}${suffix}`;
}
