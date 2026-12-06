import { describe, expect, test } from "bun:test";
import { step } from "../step";
import type { Action, SessionPhase } from "../types";
import { after, expectRejected, inPhase, join, load, lobby, NOW, people, play } from "./fixtures";

const id = join(1).participantId;
const choose = (groupIndex: number): Action => ({
    type: "choose_group",
    participantId: id,
    groupIndex,
});
const move = (groupIndex: number): Action => ({
    type: "move_participant",
    participantId: id,
    groupIndex,
});
const remove: Action = { type: "remove_participant", participantId: id };

// One participant: without a group in self-select, in group 0 in auto.
const waiting = () => after(lobby({ assignmentMode: "self_select" }), join(1));
const grouped = () => after(lobby(), join(1));

const allowed: SessionPhase[] = ["lobby", "question_closed", "paused"];
const blocked: SessionPhase[] = ["question_ready", "question_open"];
const over: SessionPhase[] = ["ended", "submitted"];

describe.each([
    ["choose a group", waiting, choose(2), "group_chosen"],
    ["move a participant", grouped, move(2), "participant_moved"],
    ["remove a participant", grouped, remove, "participant_removed"],
] as const)("%s", (_name, start, action, event) => {
    test.each(allowed)("is accepted in %s", (phase) => {
        const result = step(inPhase(start(), phase), action, NOW);
        expect(result.events).toEqual([{ type: event, participantId: id }]);
    });

    test.each(blocked)("is refused in %s", (phase) => {
        expectRejected(inPhase(start(), phase), action, "wrong_state");
    });

    test.each(over)("is refused once %s", (phase) => {
        expectRejected(inPhase(start(), phase), action, "session_ended");
    });

    test("needs a session", () => {
        expectRejected(play(load), action, "wrong_state");
    });

    test("needs a participant who exists", () => {
        expectRejected(lobby(), action, "invalid_payload");
    });

    test("refuses a removed participant", () => {
        expectRejected(after(start(), remove), action, "not_eligible");
    });
});

describe("what changes", () => {
    test("choosing sets the group", () => {
        expect(people(after(waiting(), choose(2)))[0]?.groupIndex).toBe(2);
    });

    test("a group is picked only once", () => {
        expectRejected(after(waiting(), choose(2)), choose(1), "duplicate");
        expectRejected(grouped(), choose(1), "duplicate");
    });

    test("the host can move someone, including someone who hasn't picked", () => {
        expect(people(after(grouped(), move(3)))[0]?.groupIndex).toBe(3);
        expect(people(after(waiting(), move(1)))[0]?.groupIndex).toBe(1);
    });

    test.each([-1, 5, 1.5])("there is no group %p", (index) => {
        expectRejected(waiting(), choose(index), "invalid_payload");
        expectRejected(grouped(), move(index), "invalid_payload");
    });

    test("removing keeps the record but marks it", () => {
        const [participant] = people(after(grouped(), remove));
        expect(participant).toMatchObject({ id, removed: true, groupIndex: 0 });
    });

    test("others are left alone", () => {
        const two = after(grouped(), join(2));
        expect(people(after(two, remove))[1]).toBe(people(two)[1]);
    });
});
