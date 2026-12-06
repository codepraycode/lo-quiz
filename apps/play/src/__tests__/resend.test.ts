import { describe, expect, test } from "bun:test";
import type { PlayerState } from "@lo-quiz/shared";
import { shouldResend, type Unconfirmed } from "../player/resend";

const answer: Unconfirmed = { index: 2, option: 1, status: "unsent", resent: false };

const open = (index = 2, you: object = {}): PlayerState => ({
    screen: "question_open",
    index,
    total: 4,
    type: "multiple_choice",
    prompt: "?",
    options: ["a", "b"],
    imageUrl: null,
    endsAt: 0,
    you: { fullName: "Ada Obi", group: "Group A", canAnswer: true, option: null, ...you },
});

describe("re-sending an answer after reconnecting", () => {
    test("goes again while its question is still open", () => {
        expect(shouldResend(answer, open())).toBe(true);
        // The connection dropped before the first send had failed.
        expect(shouldResend({ ...answer, status: "sending" }, open())).toBe(true);
    });

    test.each<[string, Unconfirmed | null, PlayerState]>([
        ["nothing was tapped", null, open()],
        ["it was already sent again", { ...answer, resent: true }, open()],
        ["another question is open", answer, open(3)],
        ["the console already has it", answer, open(2, { option: 1 })],
        ["this phone can't answer", answer, open(2, { canAnswer: false })],
        // After a console restart the question is asked again, from a pause.
        ["the game is paused", answer, { screen: "paused", you: { fullName: "A B", group: null } }],
    ])("not when %s", (_why, pending, state) => {
        expect(shouldResend(pending, state)).toBe(false);
    });
});
