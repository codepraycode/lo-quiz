import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { GroupNameCarousel } from "../host/GroupNameCarousel";

const carousel = (names: string[], count = 3) =>
    renderToStaticMarkup(
        <GroupNameCarousel count={count} names={names} maxLength={20} onChange={() => {}} />,
    );

describe("GroupNameCarousel", () => {
    test("shows one group at a time and where it is in the list", () => {
        const out = carousel(["Group A", "Group B", "Group C"]);

        expect(out).toContain("Group 1 of 3");
        expect(out).toContain("Edit Group A");
        // The other groups are reached by the arrows and the chips, not shown as boxes.
        expect(out.match(/<input/g)?.length).toBe(1);
    });

    test("has arrows and a chip for each group", () => {
        const out = carousel(["Group A", "Group B", "Group C"]);

        expect(out).toContain("Previous group");
        expect(out).toContain("Next group");
        for (const letter of [">A<", ">B<", ">C<"]) expect(out).toContain(letter);
    });

    test("offers to go back to the usual name only for a renamed group", () => {
        expect(carousel(["Group A", "Group B", "Group C"])).not.toContain("Use the usual name");
        expect(carousel(["Lions", "Group B", "Group C"])).toContain("Use the usual name, Group A");
    });
});
