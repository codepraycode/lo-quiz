// A whole game with simulated phones (spec §9), played only through the engine's public face:
// actions in, `tick` when `nextTickAt` asks, screens read through the views.

import { describe, expect, test } from "bun:test";
import { formatScore } from "@lo-quiz/shared";
import { nextTickAt } from "../question-cycle";
import { replay, type SavedAction } from "../recovery";
import { standings } from "../standings";
import { initialState, step } from "../step";
import type { Action, GameState } from "../types";
import { hostView, playerView, tvView } from "../views";
import { examplePackage, join, NOW, open } from "./fixtures";

const question = (n: number, type: string, options: string[], correctIndex: number | null) => ({
    id: `00000000-0000-0000-0000-00000000010${n}`,
    type,
    category: "general",
    prompt: `Question ${n}`,
    options,
    correctIndex,
});

const quiz = {
    ...examplePackage,
    questions: [
        question(0, "multiple_choice", ["a", "b", "c"], 1),
        question(1, "true_false", ["True", "False"], 0),
        question(2, "poll", ["a", "b"], null),
        question(3, "multiple_choice", ["a", "b"], 0),
        question(4, "multiple_choice", ["a", "b", "c", "d"], 2),
    ],
};

// Student n is NAMES[n - 1].
const NAMES = [
    "Ada Obi",
    "Bola Ade",
    "Chidi Eze",
    "Dayo Ola",
    "Emeka Uba",
    "Funmi Ayo",
    "Grace Ali",
    "Hassan Bello",
];
const idOf = (n: number) => join(n).participantId;
const student = (n: number) => join(n, { fullName: NAMES[n - 1] ?? "" });

type RevealMode = "answer_and_stats" | "stats_only";

/** The laptop: the engine, a clock and the log of accepted actions. */
function room(revealMode: RevealMode) {
    let state: GameState = initialState;
    let now = NOW;
    let log: SavedAction[] = [];
    const joined = new Set<number>();

    /** Holds after every step of the game. */
    function checkNoLeaks() {
        const tv = JSON.stringify(tvView(state));
        for (const name of NAMES) expect(tv).not.toContain(name);

        const screens = [tv];
        for (const n of joined) {
            const phone = JSON.stringify(playerView(state, idOf(n)));
            for (const name of NAMES.filter((other) => other !== NAMES[n - 1])) {
                expect(phone).not.toContain(name);
            }
            screens.push(phone);
        }

        const mayReveal =
            revealMode === "answer_and_stats" &&
            (tvView(state) as { screen: string }).screen === "question_closed";
        if (!mayReveal) {
            for (const screen of screens) expect(screen).not.toContain('"correct"');
        }
    }

    /** Applies an action one second later and returns what happened. */
    function send(action: Action, at = now + 1000) {
        now = at;
        const result = step(state, action, now);
        if (result.events[0]?.type !== "rejected") {
            state = result.state;
            log.push({ action, at: now });
        }
        checkNoLeaks();
        return result.events.map((event) => (event.type === "rejected" ? event.code : event.type));
    }

    return {
        send,
        state: () => state,
        log: () => log,
        join(n: number) {
            joined.add(n);
            return send(student(n));
        },
        /** Lets time pass until the engine's next timer. */
        wait() {
            const due = nextTickAt(state);
            if (due === null) throw new Error(`No timer is running in ${state.phase}`);
            return send({ type: "tick" }, due);
        },
        /** A phone taps an option, if its screen lets it. */
        tap(n: number, option: number) {
            const view = playerView(state, idOf(n)) as {
                screen: string;
                index: number;
                you: { canAnswer?: boolean };
            };
            if (view.screen !== "question_open" || !view.you.canAnswer) return ["cannot"];
            return send({
                type: "answer",
                participantId: idOf(n),
                questionIndex: view.index,
                option,
            });
        },
        /** The program dies and starts again from what it had saved. */
        crash() {
            const onDisk: SavedAction[] = JSON.parse(JSON.stringify(log));
            const before = state;
            state = replay(onDisk);
            expect(state).toEqual(before);
            log = onDisk;
            return send({ type: "recover" });
        },
    };
}

function play(revealMode: RevealMode) {
    const game = room(revealMode);
    const closedScreens: object[] = [];
    const keepScreen = () => closedScreens.push(tvView(game.state()));

    game.send({ type: "load_exercise", package: quiz });
    game.send({ ...open, settings: { groupCount: 3, revealMode } });
    // Groups fill in turn: A gets 1 and 4, B gets 2 and 5, C gets 3 and 6.
    for (const n of [1, 2, 3, 4, 5, 6]) game.join(n);
    game.send({ type: "start" });
    game.wait();

    // Question 0. Student 7 arrives while it is open; student 6 says nothing.
    game.join(7);
    expect(game.tap(7, 1)).toEqual(["cannot"]);
    game.tap(1, 1);
    game.tap(4, 0);
    game.tap(2, 1);
    game.tap(5, 1);
    game.tap(3, 0);
    expect(game.wait()).toEqual(["question_closed"]);
    keepScreen();

    // Question 1, reached by autopilot. Everyone answers, so it closes early.
    game.wait();
    game.wait();
    for (const [n, option] of [
        [1, 0],
        [4, 0],
        [7, 1],
        [2, 0],
        [5, 1],
        [3, 0],
    ] as const) {
        game.tap(n, option);
    }
    expect(game.tap(6, 0)).toEqual(["answer_accepted", "question_closed"]);
    keepScreen();

    // A break: no timers, a newcomer, a new group name, and no new groups.
    game.send({ type: "pause" });
    expect(nextTickAt(game.state())).toBeNull();
    game.join(8);
    const settings = { groupCount: 3, revealMode, groupNames: ["", "", "Lions"] };
    expect(game.send({ type: "configure", settings: { ...settings, groupCount: 4 } })).toEqual([
        "wrong_state",
    ]);
    expect(game.send({ type: "configure", settings })).toEqual(["settings_changed"]);
    game.send({ type: "resume" });

    // Question 2, a poll.
    game.send({ type: "next" });
    game.wait();
    expect(game.send({ type: "pause" })).toEqual(["wrong_state"]);
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) game.tap(n, n % 2);
    keepScreen();

    // Question 3, which the host skips.
    game.wait();
    game.wait();
    game.tap(1, 0);
    game.send({ type: "skip" });
    keepScreen();
    game.send({ type: "remove_participant", participantId: idOf(5) });

    // Question 4. The laptop dies halfway through, so it is asked again.
    game.send({ type: "next" });
    game.wait();
    game.tap(1, 0);
    game.tap(2, 2);
    expect(game.crash()).toEqual(["recovered"]);
    expect(game.send({ type: "resume" })).toEqual(["resumed", "question_ready"]);
    game.wait();
    // Student 4 comes back on another phone with the same number.
    expect(game.join(4)).toEqual(["participant_resumed"]);
    for (const [n, option] of [
        [1, 2],
        [4, 2],
        [7, 2],
        [2, 0],
        [8, 2],
        [3, 1],
        [6, 3],
    ] as const) {
        game.tap(n, option);
    }
    keepScreen();

    expect(game.wait()).toEqual(["game_ended"]);
    return { game, closedScreens };
}

describe.each(["answer_and_stats", "stats_only"] as const)("a full game, %s", (revealMode) => {
    const { game, closedScreens } = play(revealMode);

    test("ends with the group scores worked out by hand", () => {
        const table = standings(game.state()).map((r) => [
            r.groupIndex,
            r.perQuestion.map(formatScore),
            formatScore(r.total),
            r.position,
        ]);

        // Questions 2 (poll) and 3 (skipped) are not scored.
        expect(table).toEqual([
            [0, ["0.50", "0.67", "—", "—", "1.00"], "2.17", 1],
            [1, ["1.00", "0.50", "—", "—", "0.50"], "2.00", 2],
            [2, ["0.00", "1.00", "—", "—", "0.00"], "1.00", 3],
        ]);
    });

    test("marks the answer only when the host chose to", () => {
        const marked = closedScreens.map((screen) => "correct" in screen);
        // The poll and the skipped question have nothing to mark in either mode.
        const reveals = revealMode === "answer_and_stats";

        expect(marked).toEqual([reveals, reveals, false, false, reveals]);
    });

    test("tells each phone its group's final place", () => {
        expect(playerView(game.state(), idOf(7))).toMatchObject({
            screen: "ended",
            you: { group: "Group A", position: 1 },
        });
        expect(playerView(game.state(), idOf(6))).toMatchObject({
            you: { group: "Lions", position: 3 },
        });
        expect(playerView(game.state(), idOf(5))).toEqual({ screen: "removed" });
        expect(hostView(game.state())).toMatchObject({ screen: "ended" });
    });

    test("can be rebuilt from its log, and then submitted", () => {
        expect(replay(game.log())).toEqual(game.state());
        expect(game.send({ type: "results_received" })).toEqual(["results_submitted"]);
        expect(game.state().phase).toBe("submitted");
    });
});
