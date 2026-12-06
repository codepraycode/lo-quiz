import { describe, expect, test } from "bun:test";
import { step } from "../step";
import type { Action, GameState, SessionPhase } from "../types";
import { expectRejected, load, NOW, open, play } from "./fixtures";

type Register = Extract<Action, { type: "register" }>;

// Made-up numbers: 08030000001, 08030000002, …
const join = (n: number, changes: Partial<Register> = {}): Register => ({
    type: "register",
    participantId: `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`,
    sessionToken: `token-${n}`,
    fullName: "Ada Obi",
    phone: `0803000${String(n).padStart(4, "0")}`,
    ...changes,
});

const lobby = (settings: object = {}) => play(load, { ...open, settings });

function people(state: GameState) {
    if (state.phase === "idle" || state.phase === "loaded") throw new Error("No session");
    return state.participants;
}

const after = (state: GameState, action: Action) => step(state, action, NOW).state;

// Later tasks reach these phases by playing. Until then, set the phase directly.
const inPhase = (state: GameState, phase: SessionPhase) => ({ ...state, phase }) as GameState;

const underWay: SessionPhase[] = ["question_ready", "question_open", "question_closed", "paused"];

/** The lobby with participant 1 removed (the host can do this from M1-07). */
function withRemoved(): GameState {
    const state = after(lobby(), join(1));
    const removed = people(state).map((p) => ({ ...p, removed: true }));
    return { ...state, participants: removed } as GameState;
}

describe("register", () => {
    test("adds a participant with a cleaned name and phone", () => {
        const action = join(1, { fullName: "  Ada   Obi ", phone: "+234 803 000 0001" });
        const { state, events } = step(lobby(), action, NOW);

        expect(events).toEqual([
            { type: "participant_registered", participantId: action.participantId },
        ]);
        expect(people(state)).toEqual([
            {
                id: action.participantId,
                fullName: "Ada Obi",
                phone: "+2348030000001",
                sessionToken: "token-1",
                groupIndex: 0,
                removed: false,
            },
        ]);
    });

    test("auto mode fills the groups in turn", () => {
        let state = lobby({ groupCount: 3 });
        for (const n of [1, 2, 3, 4]) state = after(state, join(n));

        expect(people(state).map((p) => p.groupIndex)).toEqual([0, 1, 2, 0]);
    });

    test("a removed participant doesn't count towards a group's size", () => {
        const state = after(withRemoved(), join(2));
        expect(people(state)[1]?.groupIndex).toBe(0);
    });

    test("self-select leaves the group to be chosen", () => {
        const state = after(lobby({ assignmentMode: "self_select" }), join(1));
        expect(people(state)[0]?.groupIndex).toBeNull();
    });

    test("needs a good name and a Nigerian number", () => {
        expectRejected(lobby(), join(1, { fullName: "A" }), "invalid_name");
        expectRejected(lobby(), join(1, { phone: "+44 7700 900000" }), "invalid_phone");
    });

    test("refuses a missing or reused id", () => {
        const state = after(lobby(), join(1));

        expectRejected(state, join(2, { participantId: "" }), "invalid_payload");
        expectRejected(state, join(2, { sessionToken: "" }), "invalid_payload");
        expectRejected(state, join(2, { participantId: join(1).participantId }), "invalid_payload");
    });

    test("is refused before the lobby opens", () => {
        expectRejected(play(), join(1), "lobby_closed");
        expectRejected(play(load), join(1), "lobby_closed");
    });
});

describe("resume by phone number", () => {
    test("returns the same participant, unchanged, however the number is typed", () => {
        const state = after(lobby(), join(1));
        const again = join(2, { fullName: "Someone Else", phone: "2348030000001" });
        const result = step(state, again, NOW);

        expect(result.events).toEqual([
            { type: "participant_resumed", participantId: join(1).participantId },
        ]);
        expect(result.state).toBe(state);
    });

    test.each([...underWay, "ended", "submitted"] as SessionPhase[])(
        "works in %s with late joining off",
        (phase) => {
            const state = inPhase(after(lobby({ lateJoining: false }), join(1)), phase);

            expect(step(state, join(1), NOW).events[0]?.type).toBe("participant_resumed");
        },
    );

    test("a removed participant stays out", () => {
        expectRejected(withRemoved(), join(1), "not_eligible");
    });

    test("a new session knows nobody", () => {
        expect(people(lobby())).toEqual([]);
    });
});

describe("late joining", () => {
    test.each(underWay)("is accepted in %s when on", (phase) => {
        const state = inPhase(lobby(), phase);

        expect(step(state, join(1), NOW).events[0]?.type).toBe("participant_registered");
    });

    test.each(underWay)("is refused in %s when off", (phase) => {
        expectRejected(inPhase(lobby({ lateJoining: false }), phase), join(1), "lobby_closed");
    });

    test("when off, the lobby still accepts people", () => {
        expect(people(after(lobby({ lateJoining: false }), join(1)))).toHaveLength(1);
    });

    test.each(["ended", "submitted"] as SessionPhase[])("is never accepted once %s", (phase) => {
        expectRejected(inPhase(lobby(), phase), join(1), "session_ended");
    });
});
