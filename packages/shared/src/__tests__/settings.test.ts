import { describe, expect, test } from "bun:test";
import { defaultGroupName, hostPinSchema, sessionSettingsSchema } from "../settings";

const schema = sessionSettingsSchema();
const accepts = (input: object) => schema.safeParse(input).success;

describe("sessionSettingsSchema", () => {
    test("defaults match the spec", () => {
        expect(schema.parse({})).toEqual({
            groupCount: 5,
            groupNames: ["Group A", "Group B", "Group C", "Group D", "Group E"],
            assignmentMode: "auto",
            revealMode: "answer_and_stats",
            advanceMode: "autopilot",
            autopilotDelayS: 8,
            getReadyS: 3,
            lateJoining: true,
            tvSound: false,
        });
    });

    test("group count stays within the exercise's limits", () => {
        const narrow = sessionSettingsSchema({ min: 3, max: 4 });
        expect(narrow.safeParse({ groupCount: 3 }).success).toBe(true);
        expect(narrow.safeParse({ groupCount: 2 }).success).toBe(false);
        expect(narrow.safeParse({ groupCount: 5 }).success).toBe(false);
    });

    test.each([
        [{ min: 2, max: 4 }, 4],
        [{ min: 6, max: 10 }, 6],
    ])("with limits %o the default count is %i", (limits, count) => {
        const parsed = sessionSettingsSchema(limits).parse({});
        expect(parsed.groupCount).toBe(count);
        expect(parsed.groupNames).toHaveLength(count);
    });

    test("cleans names and fills in the ones left out", () => {
        const parsed = schema.parse({ groupCount: 3, groupNames: ["  Red   Lions ", ""] });
        expect(parsed.groupNames).toEqual(["Red Lions", "Group B", "Group C"]);
    });

    test("a group name has at most 24 characters", () => {
        expect(accepts({ groupNames: ["a".repeat(24)] })).toBe(true);
        expect(accepts({ groupNames: ["a".repeat(25)] })).toBe(false);
    });

    test.each([
        [["Lions", "Lions"]],
        [["Lions", "lions"]],
        [["Red Lions", "red  lions"]],
        // Clashes with the default name of the second group.
        [["Group B"]],
    ])("rejects groups that share a name: %p", (groupNames) => {
        expect(accepts({ groupNames })).toBe(false);
    });

    test("rejects more names than groups", () => {
        expect(accepts({ groupCount: 2, groupNames: ["a", "b", "c"] })).toBe(false);
    });

    test("accepts its own output, so saved settings can be read back", () => {
        const saved = schema.parse({ groupNames: ["Lions"] });
        expect(schema.parse(saved)).toEqual(saved);
    });

    test.each([
        ["autopilotDelayS", 3, 60],
        ["getReadyS", 0, 5],
    ])("%s is %i–%i whole seconds", (field, min, max) => {
        expect(accepts({ [field]: min })).toBe(true);
        expect(accepts({ [field]: max })).toBe(true);
        for (const value of [min - 1, max + 1, min + 0.5]) {
            expect(accepts({ [field]: value })).toBe(false);
        }
    });

    test.each(["assignmentMode", "revealMode", "advanceMode"])("rejects unknown %s", (field) => {
        expect(accepts({ [field]: "other" })).toBe(false);
    });

    test("drops a PIN sent with the settings", () => {
        expect(schema.parse({ hostPin: "1234" })).not.toHaveProperty("hostPin");
    });
});

describe("defaultGroupName", () => {
    test("carries on after Z", () => {
        expect([0, 25, 26, 27].map(defaultGroupName)).toEqual([
            "Group A",
            "Group Z",
            "Group AA",
            "Group AB",
        ]);
    });
});

describe("hostPinSchema", () => {
    test.each(["0000", "12345", "123456"])("accepts %s", (pin) => {
        expect(hostPinSchema.safeParse(pin).success).toBe(true);
    });

    test.each(["", "123", "1234567", "12a4", " 1234", 1234])("rejects %p", (pin) => {
        expect(hostPinSchema.safeParse(pin).success).toBe(false);
    });
});
