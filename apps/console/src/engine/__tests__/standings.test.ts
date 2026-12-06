import { describe, expect, test } from "bun:test";
import { standings } from "../standings";
import { step } from "../step";
import type { Action, GameState } from "../types";
import { after, join, load, lobby, NOW, play } from "./fixtures";

// The sample question's correct answer is option 1.
const answer = (n: number, option: number): Action => ({
    type: "answer",
    participantId: join(n).participantId,
    questionIndex: 0,
    option,
});

function openedGame() {
    let state = lobby({ groupCount: 2 });
    for (const n of [1, 2, 3, 4]) state = after(state, join(n));
    state = after(state, { type: "start" });
    return step(state, { type: "tick" }, NOW + 3000).state;
}

const send = (state: GameState, action: Action) => step(state, action, NOW + 4000).state;

// Group 0 holds participants 1 and 3; group 1 holds 2 and 4.
const closedGame = [answer(1, 1), answer(2, 1), answer(3, 0), answer(4, 1)].reduce(
    send,
    openedGame(),
);

describe("standings", () => {
    test("scores the groups once the question closes", () => {
        expect(closedGame.phase).toBe("question_closed");
        expect(standings(closedGame)).toEqual([
            { groupIndex: 1, perQuestion: [1], total: 1, position: 1 },
            { groupIndex: 0, perQuestion: [0.5], total: 0.5, position: 2 },
        ]);
    });

    test("leave out the question that is still open", () => {
        const state = send(openedGame(), answer(1, 1));

        expect(state.phase).toBe("question_open");
        expect(standings(state).map((r) => [r.perQuestion, r.total])).toEqual([
            [[], 0],
            [[], 0],
        ]);
    });

    test("moving someone afterwards doesn't change a finished score", () => {
        const moved = after(closedGame, {
            type: "move_participant",
            participantId: join(3).participantId,
            groupIndex: 1,
        });

        expect(standings(moved)).toEqual(standings(closedGame));
    });

    test("are empty before there is a session", () => {
        expect(standings(play(load))).toEqual([]);
    });
});
