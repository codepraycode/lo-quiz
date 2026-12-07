import { describe, expect, test } from "bun:test";
import { type PlayerState, playerStateSchema } from "@lo-quiz/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { secondsLeft } from "../countdown";
import { PlayerView } from "../player/PlayerView";
import { ordinal, resultOf } from "../player/result";

type Closed = Extract<PlayerState, { screen: "question_closed" }>;

const you = { fullName: "Ada Obi", group: "Group A" };
const question = {
    index: 0,
    total: 4,
    type: "multiple_choice" as const,
    prompt: "Who succeeded Moses?",
    options: ["Aaron", "Joshua"],
};

const open = (extra: object = {}): PlayerState => ({
    screen: "question_open",
    ...question,
    imageUrl: null,
    endsAt: Date.now() + 20_000,
    you: { ...you, canAnswer: true, option: null, ...extra },
});

const closed = (own: Partial<Closed["you"]>, skipped = false): Closed => ({
    screen: "question_closed",
    ...question,
    distribution: [1, 1],
    skipped,
    groupScores: [1],
    standings: [],
    you: { ...you, eligible: true, answered: true, position: 2, ...own },
});

/** The screen as text, after checking that the console could really send it. */
function show(state: PlayerState, sending: number | null = null, online = true) {
    playerStateSchema.parse(state);
    return renderToStaticMarkup(
        <PlayerView
            state={state}
            online={online}
            clockOffset={0}
            sending={sending}
            problem={null}
            onJoin={async () => null}
            onChoose={() => {}}
            onAnswer={() => {}}
        />,
    ).replaceAll("&#x27;", "'");
}

describe("player screens", () => {
    test.each<[string, PlayerState, string]>([
        ["waiting", { screen: "waiting" }, "Not started yet"],
        ["join", { screen: "join" }, "Your phone number"],
        ["removed", { screen: "removed" }, "removed"],
        ["lobby", { screen: "lobby", you }, "You're in, Group A"],
        ["paused", { screen: "paused", you }, "Paused"],
        ["countdown", { screen: "question_ready", index: 3, total: 12, you }, "Question 4 of 12"],
        [
            "ended",
            { screen: "ended", standings: [], podium: [], you: { ...you, position: 1 } },
            "Group A is in 1st place",
        ],
    ])("%s", (_name, state, text) => {
        expect(show(state)).toContain(text);
    });

    test("a group can be chosen only when the console allows it", () => {
        const groups = [{ name: "Group A", members: 1 }];
        expect(show({ screen: "choose_group", canChoose: true, groups })).not.toContain(
            'disabled=""',
        );
        expect(show({ screen: "choose_group", canChoose: false, groups })).toContain('disabled=""');
    });

    test("an open question can be answered once", () => {
        expect(show(open())).not.toContain('disabled=""');

        for (const screen of [show(open({ option: 1 })), show(open(), 1)]) {
            expect(screen).toContain("Locked in");
            expect(screen).toContain('disabled=""');
        }
    });

    test("offline, a tap is not called locked in until the console has it", () => {
        expect(show(open(), 1, false)).toContain("Not sent yet");
        expect(show(open(), 1, false)).not.toContain("Locked in");
        expect(show(open({ option: 1 }), null, false)).toContain("Locked in");
    });

    test("a late joiner is told why they can't answer", () => {
        const screen = show(open({ canAnswer: false }));
        expect(screen).toContain("next question");
        expect(screen).toContain('disabled=""');
    });

    test("when time is up the buttons stop", () => {
        const state = { ...open(), endsAt: Date.now() - 1 } as PlayerState;
        expect(show(state)).toContain("Time's up");
    });

    test.each<[Partial<Closed["you"]>, boolean, string]>([
        [{ correct: true }, false, "Correct!"],
        [{ correct: false }, false, "Not this time"],
        [{ correct: false, answered: false }, false, "No answer"],
        // Stats only, or a poll: nothing says right or wrong.
        [{}, false, "Answer received"],
        [{ answered: false }, false, "No answer"],
        [{ eligible: false, answered: false }, false, "You'll play from the next question"],
        [{}, true, "Question skipped"],
    ])("after the question, %p (skipped: %p) reads %s", (own, skipped, text) => {
        expect(resultOf(closed(own, skipped)).text).toBe(text);
        expect(show(closed(own, skipped))).toContain("Group A is in 2nd place");
    });
});

describe("helpers", () => {
    test.each([
        [1, "1st"],
        [2, "2nd"],
        [3, "3rd"],
        [4, "4th"],
        [11, "11th"],
        [12, "12th"],
        [13, "13th"],
        [21, "21st"],
    ])("ordinal(%i) is %s", (n, text) => {
        expect(ordinal(n)).toBe(text);
    });

    test("seconds left follow the laptop's clock, not the phone's", () => {
        // The phone is 5 s behind the laptop.
        expect(secondsLeft(30_000, 5000, 10_000)).toBe(15);
        expect(secondsLeft(30_000, 0, 29_001)).toBe(1);
        expect(secondsLeft(30_000, 0, 40_000)).toBe(0);
    });

    test("a message that took a moment to arrive doesn't add a second", () => {
        // 3 s to go, with an offset that is 22 ms out.
        expect(secondsLeft(13_000, -22, 10_000)).toBe(3);
        // Never 0 early: the phone stops taking answers at 0.
        expect(secondsLeft(30_000, 0, 29_999)).toBe(1);
        expect(secondsLeft(30_000, 0, 30_000)).toBe(0);
    });
});
