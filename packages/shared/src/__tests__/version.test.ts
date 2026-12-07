import { describe, expect, test } from "bun:test";
import { versionStanding } from "../version";

const cloud = { latest: "1.10.0", minimum: "1.2.0" };

describe("console version rules", () => {
    test.each([
        ["1.10.0", "current"],
        ["2.0.0", "current"],
        // Numbers, not letters: 9 is below 10.
        ["1.9.3", "update_available"],
        ["1.2.0", "update_available"],
        ["1.1.9", "too_old"],
        ["0.9.0", "too_old"],
        ["1.9.0-beta", "update_available"],
    ] as const)("%s is %s", (version, standing) => {
        expect(versionStanding(version, cloud)).toBe(standing);
    });

    test("development builds and nonsense are left alone", () => {
        expect(versionStanding("0.0.0-dev", cloud)).toBe("current");
        expect(versionStanding("dev", cloud)).toBe("current");
        expect(versionStanding("1.0.0", { latest: "soon", minimum: "v2" })).toBe("current");
    });
});
