import { describe, expect, test } from "bun:test";
import { countByExercise, gamesText, peopleIn } from "../games";

describe("games with results", () => {
    test("counts the people who took part, not those the host removed", () => {
        const payload = {
            participants: [{ removed: false }, { removed: true }, { removed: false }],
        };
        expect(peopleIn(payload)).toBe(2);
    });

    test("counts nobody for a record it cannot read", () => {
        expect(peopleIn(null)).toBe(0);
        expect(peopleIn({ participants: "no" })).toBe(0);
    });

    test("says how many games in words", () => {
        expect(gamesText(1)).toBe("1 game");
        expect(gamesText(3)).toBe("3 games");
    });

    test("counts the games of each exercise", () => {
        const counts = countByExercise([
            { exerciseId: "a" },
            { exerciseId: "b" },
            { exerciseId: "a" },
        ]);
        expect(counts.get("a")).toBe(2);
        expect(counts.get("b")).toBe(1);
        expect(counts.get("c")).toBeUndefined();
    });
});
