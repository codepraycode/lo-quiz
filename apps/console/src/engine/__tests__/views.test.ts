import { describe, expect, test } from "bun:test";
import { hostStateSchema, playerStateSchema, tvStateSchema } from "@lo-quiz/shared";
import { step } from "../step";
import type { Action, GameState } from "../types";
import { hostView, playerView, tvView } from "../views";
import { after, examplePackage, inPhase, join, load, NOW, open, play } from "./fixtures";

const NAMES = ["Ada Obi", "Bola Ade", "Chidi Eze"];
const ids = NAMES.map((_, i) => join(i + 1).participantId);
const [ADA = "", BOLA = "", CHIDI = ""] = ids;

const [first] = examplePackage.questions;
const game = {
    ...examplePackage,
    exercise: { ...examplePackage.exercise, memoryVerse: "Faith without works is dead" },
    questions: [
        { ...first, bibleRef: "Joshua 1:1" },
        {
            ...first,
            id: "44444444-4444-4444-4444-444444444444",
            type: "poll",
            correctIndex: null,
        },
    ],
};

const answer = (participantId: string, option: number): Action => ({
    type: "answer",
    participantId,
    questionIndex: 0,
    option,
});

/** Ada (group A) is right, Bola (group B) is wrong, Chidi (group A) says nothing. */
function stages(settings: object = {}) {
    let lobby = play(
        { ...load, package: game },
        { ...open, settings: { groupCount: 2, ...settings } },
    );
    NAMES.forEach((fullName, i) => {
        lobby = after(lobby, join(i + 1, { fullName }));
    });
    const ready = after(lobby, { type: "start" });
    const opened = step(ready, { type: "tick" }, NOW + 3000).state;
    const answered = [answer(ADA, 1), answer(BOLA, 0)].reduce(
        (state, action) => step(state, action, NOW + 4000).state,
        opened,
    );
    const closed = step(answered, { type: "tick" }, NOW + 30_000).state;
    // The poll, which ends the game.
    const poll = step(after(closed, { type: "next" }), { type: "tick" }, NOW + 60_000).state;
    const pollClosed = step(poll, { type: "tick" }, NOW + 90_000).state;
    const ended = after(pollClosed, { type: "next" });
    return { lobby, ready, opened, answered, closed, poll, pollClosed, ended };
}

const shown = stages();
const hidden = stages({ revealMode: "stats_only" });
const everyStage: GameState[] = [...Object.values(shown), inPhase(shown.closed, "paused")];

/** Everything that belongs to one person and must not reach anyone else. */
const privateTo = (n: number) => [
    NAMES[n - 1] ?? "",
    join(n).participantId,
    join(n).sessionToken,
    `+234803000000${n}`,
];

const expectNone = (view: unknown, secrets: string[]) => {
    const text = JSON.stringify(view);
    for (const secret of secrets) expect(text).not.toContain(secret);
};

describe("what is sent", () => {
    const stagesToCheck = [
        ...everyStage,
        ...Object.values(hidden),
        after(shown.lobby, { type: "pause" }),
        after(shown.closed, { type: "pause" }),
        after(shown.ready, { type: "recover" }),
        after(shown.answered, { type: "skip" }),
        play(load),
    ];

    // The schemas are strict, so an extra field fails here.
    test("every view matches its message format", () => {
        for (const state of stagesToCheck) {
            tvStateSchema.parse(tvView(state));
            hostStateSchema.parse(hostView(state));
            for (const id of [null, ...ids]) playerStateSchema.parse(playerView(state, id));
        }
    });
});

describe("no leaks, at any stage", () => {
    test("the TV never has anything about a person", () => {
        for (const state of everyStage) {
            expectNone(tvView(state), [1, 2, 3].flatMap(privateTo));
        }
    });

    test("a phone has nothing about anyone else", () => {
        for (const state of everyStage) {
            expectNone(playerView(state, ADA), [2, 3].flatMap(privateTo));
        }
    });

    test("no screen gets a full phone number or a session token", () => {
        const secrets = [1, 2, 3].flatMap((n) => privateTo(n).slice(2));
        for (const state of everyStage) {
            expectNone(
                [tvView(state), hostView(state), ...ids.map((id) => playerView(state, id))],
                secrets,
            );
        }
    });

    test("nothing shows the memory verse, the reference or the package", () => {
        for (const state of everyStage) {
            expectNone(
                [tvView(state), hostView(state), playerView(state, ADA)],
                ["Faith without works", "Joshua 1:1", "correctIndex", "packageVersion"],
            );
        }
    });

    test("the TV and phones get no correct answer before the question closes", () => {
        for (const state of [shown.lobby, shown.ready, shown.opened, shown.answered]) {
            expectNone([tvView(state), playerView(state, ADA)], ['"correct"']);
        }
    });

    test("stats only never marks the answer, on the TV or any phone", () => {
        for (const state of Object.values(hidden)) {
            expectNone([tvView(state), ...ids.map((id) => playerView(state, id))], ['"correct"']);
        }
    });
});

describe("lobby", () => {
    test("shows counts to the TV and the group to the student", () => {
        expect(tvView(shown.lobby)).toMatchObject({
            screen: "lobby",
            exercise: { title: "Sample exercise" },
            registered: 3,
            groups: [
                { name: "Group A", members: 2 },
                { name: "Group B", members: 1 },
            ],
        });
        expect(playerView(shown.lobby, BOLA)).toEqual({
            screen: "lobby",
            you: { fullName: "Bola Ade", group: "Group B" },
        });
    });

    test("the host also gets the settings and who is here", () => {
        expect(hostView(shown.lobby)).toMatchObject({
            settings: { revealMode: "answer_and_stats" },
            participants: [
                { id: ADA, fullName: "Ada Obi", groupIndex: 0, phoneEnd: "0001" },
                { id: BOLA, phoneEnd: "0002" },
                { id: CHIDI, phoneEnd: "0003" },
            ],
        });
    });

    test("someone unknown gets the join form, someone removed is told", () => {
        const removed = after(shown.lobby, { type: "remove_participant", participantId: ADA });

        expect(playerView(shown.lobby, null)).toEqual({ screen: "join" });
        expect(playerView(removed, ADA)).toEqual({ screen: "removed" });
        expect(hostView(removed)).toMatchObject({ registered: 2 });
    });

    test("before the lobby, everyone waits", () => {
        const loaded = play(load);
        for (const view of [tvView(loaded), hostView(loaded), playerView(loaded, null)]) {
            expect(view).toEqual({ screen: "waiting" });
        }
    });

    test("self-select offers the groups, but not around a question", () => {
        const waiting = after(
            play(load, { ...open, settings: { assignmentMode: "self_select" } }),
            join(1),
        );

        expect(playerView(waiting, ADA)).toMatchObject({
            screen: "choose_group",
            canChoose: true,
        });
        expect(playerView(inPhase(waiting, "question_open"), ADA)).toMatchObject({
            canChoose: false,
        });
    });
});

describe("question open", () => {
    test("the TV counts answers; the phone knows only its own choice", () => {
        expect(tvView(shown.answered)).toMatchObject({
            options: ["Aaron", "Joshua"],
            endsAt: NOW + 23_000,
            answered: 2,
            eligible: 3,
        });
        expect(playerView(shown.answered, ADA)).toMatchObject({
            you: { canAnswer: true, option: 1 },
        });
        expect(playerView(shown.answered, ADA)).not.toHaveProperty("answered");
    });

    test("the host sees the answer and counts per group", () => {
        expect(hostView(shown.answered)).toMatchObject({
            correct: 1,
            byGroup: [
                { answered: 1, eligible: 2 },
                { answered: 1, eligible: 1 },
            ],
        });
    });

    test("a late joiner can watch but not answer", () => {
        const late = after(shown.opened, join(4));
        expect(playerView(late, join(4).participantId)).toMatchObject({
            you: { canAnswer: false },
        });
    });
});

describe("question closed", () => {
    test("answer and stats", () => {
        expect(tvView(shown.closed)).toMatchObject({
            correct: 1,
            distribution: [1, 1],
            groupScores: [0.5, 0],
            standings: [
                { name: "Group A", total: 0.5, position: 1 },
                { name: "Group B", total: 0, position: 2 },
            ],
        });
    });

    test("each phone learns about its own answer and its group", () => {
        const you = (id: string) => (playerView(shown.closed, id) as { you: object }).you;

        expect(you(ADA)).toMatchObject({ correct: true, position: 1 });
        expect(you(BOLA)).toMatchObject({ correct: false, position: 2 });
        // No answer counts as wrong.
        expect(you(CHIDI)).toMatchObject({ answered: false, correct: false });
    });

    test("stats only still gives counts, scores and the host's answer", () => {
        expect(tvView(hidden.closed)).toMatchObject({
            distribution: [1, 1],
            groupScores: [0.5, 0],
        });
        expect(playerView(hidden.closed, ADA)).toMatchObject({
            you: { answered: true, position: 1 },
        });
        expect(hostView(hidden.closed)).toMatchObject({ correct: 1 });
    });

    test("a poll has no right or wrong", () => {
        expect(tvView(shown.pollClosed)).toMatchObject({ groupScores: [null, null] });
        for (const view of [tvView, hostView]) {
            expect(view(shown.pollClosed)).not.toHaveProperty("correct");
        }
        expect(JSON.stringify(playerView(shown.pollClosed, ADA))).not.toContain('"correct"');
    });
});

describe("ended", () => {
    test("final standings, podium and each student's group place", () => {
        expect(tvView(shown.ended)).toMatchObject({
            screen: "ended",
            podium: [{ name: "Group A" }, { name: "Group B" }],
        });
        expect(playerView(shown.ended, BOLA)).toMatchObject({ you: { position: 2 } });
    });
});

describe("TV sound", () => {
    test("every game screen on the TV follows the setting, and no phone gets it", () => {
        for (const state of everyStage) {
            if (state.phase === "idle" || state.phase === "loaded") continue;
            const loud = { ...state, settings: { ...state.settings, tvSound: true } };
            const view = tvView(loud);

            if (view.screen !== "ended") expect(view).toMatchObject({ sound: true });
            expect(playerView(loud, ADA)).not.toHaveProperty("sound");
        }
    });
});
