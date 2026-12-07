import { describe, expect, test } from "bun:test";
import { recover, replay, type SavedAction } from "../recovery";
import { initialState, step } from "../step";
import type { Action, GameState, Session } from "../types";
import { hostView, playerView, tvView } from "../views";
import { examplePackage, join, load, NOW, open } from "./fixtures";

const [first] = examplePackage.questions;
const game = {
    ...examplePackage,
    questions: [first, { ...first, id: "44444444-4444-4444-4444-444444444444" }],
};
const ADA = join(1).participantId;

const answer = (questionIndex: number): Action => ({
    type: "answer",
    participantId: ADA,
    questionIndex,
    option: 1,
});

/** What the console would have on disk: each accepted action, with its time. */
function record(from: SavedAction[], ...actions: [Action, number][]): SavedAction[] {
    let state = replay(from);
    const log = [...from];
    for (const [action, seconds] of actions) {
        const at = NOW + seconds * 1000;
        const result = step(state, action, at);
        if (result.events[0]?.type === "rejected") throw new Error(`Refused: ${action.type}`);
        state = result.state;
        log.push({ action, at });
    }
    return log;
}

// A whole two-question game. Two players, so one answer leaves a question open.
const fullGame = record(
    [],
    [{ ...load, package: game }, 0],
    [open, 0],
    [join(1), 1],
    [join(2), 2],
    [{ type: "start" }, 10],
    [{ type: "tick" }, 13],
    [answer(0), 15],
    [{ type: "tick" }, 40],
    [{ type: "next" }, 41],
    [{ type: "tick" }, 44],
    [answer(1), 45],
    [{ type: "tick" }, 70],
    [{ type: "next" }, 71],
);
// Cut points, by how many actions had been saved.
const IN_LOBBY = fullGame.slice(0, 4);
const COUNTING_DOWN = fullGame.slice(0, 5);
const MID_QUESTION = fullGame.slice(0, 7);
const BETWEEN = fullGame.slice(0, 8);

const restart = (log: SavedAction[]) => record(log, [{ type: "recover" }, 100]);

describe("replay", () => {
    test("rebuilds the game from what was saved, as read from disk", () => {
        const fromDisk: SavedAction[] = JSON.parse(JSON.stringify(fullGame));

        expect(replay(fromDisk)).toEqual(replay(fullGame));
        expect(replay(fromDisk).phase).toBe("ended");
    });

    test("an empty log is a fresh engine", () => {
        expect(replay([])).toBe(initialState);
    });

    test("stops at an action that can't be replayed", () => {
        const damaged = [...IN_LOBBY, { action: { type: "next" } as const, at: NOW }];
        expect(() => replay(damaged)).toThrow("Saved action 4 (next)");
    });
});

describe("recover", () => {
    test.each([
        ["in the lobby", IN_LOBBY, "lobby"],
        ["during the countdown", COUNTING_DOWN, "question_ready"],
        ["during a question", MID_QUESTION, "question_ready"],
        ["between questions", BETWEEN, "question_closed"],
    ])("a crash %s comes back paused", (_when, log, resumeTo) => {
        expect(replay(restart(log))).toMatchObject({ phase: "paused", resumeTo });
    });

    test("an interrupted question is asked again from the start", () => {
        const recovered = restart(MID_QUESTION);
        expect(replay(recovered)).toMatchObject({ runs: [] });

        const reopened = record(recovered, [{ type: "resume" }, 110], [{ type: "tick" }, 113]);
        const state = replay(reopened) as GameState & Session;

        expect(state.runs).toMatchObject([
            { questionIndex: 0, openedAt: NOW + 113_000, answers: {} },
        ]);
        // The same person can answer again.
        expect(step(state, answer(0), NOW + 114_000).events[0]?.type).toBe("answer_accepted");
    });

    test("resuming says which question is coming", () => {
        const paused = replay(restart(MID_QUESTION));
        const { events } = step(paused, { type: "resume" }, NOW + 110_000);

        expect(events).toEqual([{ type: "resumed" }, { type: "question_ready", questionIndex: 0 }]);
    });

    test("screens show the coming question under 'paused', without its answer", () => {
        const paused = replay(restart(MID_QUESTION));

        expect(tvView(paused)).toEqual({
            screen: "question_ready",
            index: 0,
            total: 2,
            paused: true,
            sound: false,
        });
        expect(hostView(paused)).toMatchObject({ screen: "question_ready", paused: true });
        expect(playerView(paused, ADA)).toMatchObject({ screen: "paused" });
    });

    test("a second crash recovers too, including what happened in between", () => {
        const twice = restart(
            record(restart(MID_QUESTION), [{ type: "resume" }, 110], [{ type: "tick" }, 113]),
        );

        expect(replay(twice)).toMatchObject({
            phase: "paused",
            resumeTo: "question_ready",
            runs: [],
        });
    });

    test("every point of a game can be recovered and replayed", () => {
        for (let saved = 3; saved < fullGame.length; saved += 1) {
            const log = fullGame.slice(0, saved);
            const state = replay(log);
            const { state: next, events } = recover(state);
            if (events[0]?.type !== "recovered") continue;

            expect(replay(restart(log))).toEqual(next);
        }
    });

    test.each([
        ["before there is a game", []],
        ["once the game has ended", fullGame],
        ["when already paused", record(BETWEEN, [{ type: "pause" }, 42])],
    ])("does nothing %s", (_when, log) => {
        const state = replay(log);
        const result = recover(state);

        expect(result.events).toEqual([{ type: "rejected", code: "wrong_state" }]);
        expect(result.state).toBe(state);
    });
});
