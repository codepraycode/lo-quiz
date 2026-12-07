import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { OldGamesView } from "../host/OldGamesPanel";

const html = (count: number) =>
    renderToStaticMarkup(<OldGamesView count={count} failed={false} remove={() => {}} />);

describe("the dashboard's old games panel", () => {
    test("is silent with no old games", () => {
        expect(html(0)).toBe("");
    });

    test("says how many there are and offers to delete them", () => {
        expect(html(2)).toContain("2 old games");
        expect(html(2)).toContain("Delete old games");
    });
});
