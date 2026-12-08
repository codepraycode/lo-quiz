import { describe, expect, test } from "bun:test";
import { createInternetSignal } from "../internet";

function setUp() {
    const world = { allowed: true, time: 0, takes: 100 as number | null, calls: 0 };
    const signal = createInternetSignal({
        cloudUrl: "https://cloud.test",
        allowed: () => world.allowed,
        now: () => world.time,
        reach: async () => {
            world.calls += 1;
            if (world.takes === null) throw new Error("offline");
            world.time += world.takes;
        },
    });
    return { world, signal };
}

describe("the internet bars", () => {
    test("measure the reply, and none means no bars", async () => {
        const { world, signal } = setUp();
        expect(await signal()).toBe(4);
        world.time += 60_000;
        world.takes = null;
        expect(await signal()).toBe(0);
    });

    test("don't use the network while a question is coming or open", async () => {
        const { world, signal } = setUp();
        world.allowed = false;
        expect(await signal()).toBeNull();
        world.allowed = true;
        await signal();
        world.allowed = false;
        world.time += 60_000;
        expect(await signal()).toBe(4);
        expect(world.calls).toBe(1);
    });
});
