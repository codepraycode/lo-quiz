import { describe, expect, test } from "bun:test";
import { ticksAt } from "../tv/sound";

describe("countdown ticks", () => {
    test("only the last five seconds tick, and not zero", () => {
        expect([30, 6, 5, 1, 0].map(ticksAt)).toEqual([false, false, true, true, false]);
    });
});
