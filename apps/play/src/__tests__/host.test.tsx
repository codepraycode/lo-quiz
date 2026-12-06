import { describe, expect, test } from "bun:test";
import { hostStateSchema, sessionSettingsSchema } from "@lo-quiz/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { canChange, controlsFor, type Session } from "../host/controls";
import { DashboardView } from "../host/DashboardView";

const dashboard = {
    settings: sessionSettingsSchema().parse({ groupCount: 2 }),
    groupLimits: { min: 2, max: 8 },
    participants: [
        {
            id: "00000000-0000-4000-8000-000000000001",
            fullName: "Ada Obi",
            groupIndex: 0,
            phoneEnd: "0001",
        },
    ],
};

const lobby: Session = {
    screen: "lobby",
    exercise: {
        title: "Walking by Faith",
        date: "2026-12-06",
        lessonNo: null,
        lessonTopic: null,
        biblePassage: null,
    },
    branding: { churchName: null, logoUrl: null, logoWideUrl: null },
    registered: 1,
    groups: [
        { name: "Group A", members: 1 },
        { name: "Group B", members: 0 },
    ],
    ...dashboard,
};

const question = { index: 0, total: 2, type: "multiple_choice" as const, prompt: "Who?" };

const open: Session = {
    screen: "question_open",
    ...question,
    options: ["Aaron", "Joshua"],
    imageUrl: null,
    endsAt: Date.now() + 20_000,
    answered: 0,
    eligible: 1,
    byGroup: [
        { answered: 0, eligible: 1 },
        { answered: 0, eligible: 0 },
    ],
    correct: 1,
    ...dashboard,
};

const closed: Session = {
    screen: "question_closed",
    ...question,
    options: ["Aaron", "Joshua"],
    distribution: [0, 1],
    skipped: false,
    correct: 1,
    groupScores: [1, null],
    standings: [{ groupIndex: 0, name: "Group A", total: 1, position: 1 }],
    ...dashboard,
};

const ready: Session = { screen: "question_ready", index: 0, total: 2, ...dashboard };
const ended: Session = { screen: "ended", standings: [], podium: [], ...dashboard };

const events = (state: Session) => controlsFor(state).map((c) => c.event.replace("host:", ""));

describe("dashboard controls", () => {
    test.each<[string, Session, string[]]>([
        ["lobby", lobby, ["start", "pause", "end"]],
        ["paused lobby", { ...lobby, paused: true }, ["resume", "end"]],
        ["get ready", ready, ["end"]],
        // After a restart the countdown comes back paused.
        ["paused before a question", { ...ready, paused: true }, ["resume", "end"]],
        ["open question", open, ["skip", "end"]],
        ["closed question", closed, ["next", "pause", "end"]],
        ["ended", ended, ["newGame"]],
    ])("%s", (_name, state, expected) => {
        expect(events(state)).toEqual(expected);
    });

    test("what can't be undone asks first", () => {
        const asks = [lobby, open, ended]
            .flatMap(controlsFor)
            .filter((c) => c.confirm)
            .map((c) => c.event);
        expect(new Set(asks)).toEqual(new Set(["host:end", "host:skip", "host:newGame"]));
    });

    test("nobody can start an empty game", () => {
        expect(controlsFor({ ...lobby, registered: 0 })[0]?.disabled).toBe(true);
    });

    test("the last question leads to the results", () => {
        expect(controlsFor({ ...closed, index: 1 } as Session)[0]?.label).toBe(
            "Show final results",
        );
    });

    test("people and settings change only between questions", () => {
        expect([lobby, closed, { ...ready, paused: true }].map(canChange)).toEqual([
            true,
            true,
            true,
        ]);
        expect([ready, open, ended].map(canChange)).toEqual([false, false, false]);
    });
});

describe("dashboard view", () => {
    const show = (state: Session) => {
        hostStateSchema.parse(state);
        return renderToStaticMarkup(
            <DashboardView state={state} clockOffset={0} busy={false} run={async () => true} />,
        );
    };

    test("lists people with only the end of their number", () => {
        const screen = show(lobby);
        expect(screen).toContain("Ada Obi");
        expect(screen).toContain("••0001");
    });

    test("the host sees the answer while the question is open", () => {
        expect(show(open)).toContain("correct answer");
        expect(show(open)).toContain('aria-label="Remove Ada Obi" disabled=""');
    });

    test("there is no sound setting until there is sound", () => {
        expect(show(lobby)).not.toContain("tvSound");
    });

    test.each([ready, closed, ended])("renders $screen", (state) => {
        expect(show(state)).toContain("Participants");
    });
});
