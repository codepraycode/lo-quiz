import { describe, expect, test } from "bun:test";
import type { ResultsReply } from "@lo-quiz/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { ResultsView } from "../host/ResultsPanel";

type Results = Extract<ResultsReply, { ok: true }>;
const html = (results: Partial<Results>) =>
    renderToStaticMarkup(
        <ResultsView
            results={{ ok: true, sent: false, waiting: [], ...results }}
            busy={false}
            saved={null}
            sendNow={() => {}}
            save={() => {}}
        />,
    );

const game = { sessionId: "s", title: "Faith", date: "2026-12-13", problem: "No internet." };

describe("the dashboard's results panel", () => {
    test("is silent with nothing to say", () => {
        expect(html({})).toBe("");
    });

    test("confirms the game on screen reached the cloud", () => {
        expect(html({ sent: true })).toContain("in the cloud");
    });

    test("shows what waits, why, and both ways out", () => {
        const out = html({ waiting: [{ ...game, refused: false }] });
        for (const part of ["Faith", "No internet.", "Send now", "Save as a file"]) {
            expect(out).toContain(part);
        }
        expect(out).not.toContain("refused");
    });

    test("says when the cloud has refused one", () => {
        const out = html({ waiting: [{ ...game, refused: true }] });
        expect(out).toContain("The cloud refused");
        expect(out).not.toContain("sent when it has internet");
    });
});
