import { describe, expect, test } from "bun:test";
import { type TvState, tvStateSchema } from "@lo-quiz/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { TvView } from "../tv/TvView";

type Of<S> = Extract<TvState, { screen: S }>;

const standing = (groupIndex: number, name: string, total: number, position: number) => ({
    groupIndex,
    name,
    total,
    position,
});
const standings = [standing(1, "Eagles", 2 / 3, 1), standing(0, "Lions", 0.5, 2)];

const lobby: Of<"lobby"> = {
    screen: "lobby",
    sound: false,
    exercise: {
        title: "Walking by Faith",
        date: "2026-12-06",
        lessonNo: 14,
        lessonTopic: null,
        biblePassage: "Hebrews 11",
    },
    branding: { churchName: "Sample Parish" },
    registered: 7,
    groups: [{ name: "Lions", members: 4 }],
    join: { url: "http://192.168.1.20:4747", wifiName: "Youth Wi-Fi", pin: null, site: null },
};

const closed: Of<"question_closed"> = {
    screen: "question_closed",
    sound: false,
    index: 0,
    total: 4,
    type: "multiple_choice",
    prompt: "Who succeeded Moses?",
    options: ["Aaron", "Joshua"],
    distribution: [1, 5],
    skipped: false,
    correct: 1,
    groupScores: [null, 2 / 3],
    standings,
};

/** The screen as text, after checking that the console could really send it. */
function show(state: TvState) {
    tvStateSchema.parse(state);
    return renderToStaticMarkup(<TvView state={state} clockOffset={0} />);
}

describe("TV screens", () => {
    test("the lobby shows the exercise, the way to join and the groups", () => {
        const screen = show(lobby);
        for (const text of [
            "Walking by Faith",
            "Lesson 14",
            "Hebrews 11",
            "6 December 2026",
            "Youth Wi-Fi",
            "http://192.168.1.20:4747",
            "7 joined",
            "Lions",
            "<svg",
        ]) {
            expect(screen).toContain(text);
        }
    });

    test("the online code shows only while online joining is on", () => {
        const online = "https://quiet-river.trycloudflare.com";
        const before = show(lobby);
        const after = show({
            ...lobby,
            join: {
                url: "http://192.168.1.20:4747",
                wifiName: "",
                pin: null,
                site: null,
                onlineUrl: online,
            },
        });

        expect(before).not.toContain("join online");
        expect(after).toContain("Not in the room? Scan to join online");
        // The room's own code is still there, so there is one more picture than before.
        expect(after.split('role="img"').length).toBe(before.split('role="img"').length + 1);
    });

    test("Lo! Quiz and the host logos frame the game", () => {
        const waiting: TvState = { screen: "waiting" };
        const ended: TvState = { screen: "ended", standings, podium: standings };
        for (const state of [waiting, lobby, ended]) {
            const screen = show(state);
            for (const text of ['alt="RCCG"', 'alt="YAYA"', "Quiz"]) {
                expect(screen).toContain(text);
            }
        }
    });

    test("without a network address there is no QR code", () => {
        const screen = show({ ...lobby, join: { url: null, wifiName: "", pin: null, site: null } });
        // The QR code is the only picture marked `role="img"`; the Bible passage chip has a book icon.
        expect(screen).not.toContain('role="img"');
        expect(screen).toContain("Wi-Fi");
    });

    test("the Bible passage is shown as a reference chip", () => {
        const screen = show({
            ...lobby,
            exercise: { ...lobby.exercise, biblePassage: "heb 11:1-6" },
        });
        expect(screen).toContain("Hebrews 11:1–6");
        expect(screen).toContain("rounded-full");
    });

    test("an open question shows how many have answered, not which is right", () => {
        const screen = show({
            screen: "question_open",
            sound: false,
            index: 1,
            total: 4,
            type: "true_false",
            prompt: "Moses crossed the Jordan.",
            options: ["True", "False"],
            imageUrl: null,
            endsAt: Date.now() + 15_000,
            answered: 3,
            eligible: 9,
        });
        expect(screen).toContain("3 of 9 answered");
        expect(screen).not.toContain("correct answer");
    });

    test("results show counts, the answer, scores and standings", () => {
        const screen = show(closed);
        expect(screen).toContain("correct answer");
        // Two decimals; a group with nobody eligible shows a dash.
        for (const text of [">5<", "0.67", "—", "Eagles", "0.50"]) expect(screen).toContain(text);
    });

    test("stats only marks no answer", () => {
        const { correct: _, ...statsOnly } = closed;
        expect(show(statsOnly)).not.toContain("correct answer");
    });

    test("the final cards are in finishing order, and tied groups share a place", () => {
        const standings = [
            standing(0, "Lions", 1, 2),
            standing(1, "Eagles", 3, 1),
            standing(2, "Bears", 3, 1),
        ];
        const screen = show({ screen: "ended", standings, podium: standings });
        expect(screen).toContain("Final results");
        expect(screen.match(/>1st</g)?.length).toBe(2);
        expect(screen.match(/>2nd</g)?.length).toBe(1);
        expect(screen.indexOf("Eagles")).toBeLessThan(screen.indexOf("Bears"));
        expect(screen.indexOf("Bears")).toBeLessThan(screen.indexOf("Lions"));
        expect(screen.match(/3\.00/g)?.length).toBe(2);
    });

    test("a pause is announced over the screen behind it", () => {
        expect(show({ ...lobby, paused: true })).toContain("Paused");
    });
});
