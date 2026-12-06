import { describe, expect, test } from "bun:test";
import { createPinLockout } from "../pin-lockout";

const NOW = 1_000_000;

/** A lockout after wrong tries at these seconds. */
function after(...seconds: number[]) {
    const lockout = createPinLockout();
    for (const s of seconds) lockout.recordWrong("a", NOW + s * 1000);
    return lockout;
}

const locked = (lockout: ReturnType<typeof after>, second: number, address = "a") =>
    lockout.isLocked(address, NOW + second * 1000);

describe("PIN lockout", () => {
    test("four wrong tries don't lock", () => {
        expect(locked(after(0, 1, 2, 3), 4)).toBe(false);
    });

    test("the fifth within a minute locks for 60 s", () => {
        const lockout = after(0, 10, 20, 30, 59);

        expect(locked(lockout, 59)).toBe(true);
        expect(locked(lockout, 118)).toBe(true);
        expect(locked(lockout, 119)).toBe(false);
    });

    test("tries older than a minute are forgotten", () => {
        expect(locked(after(0, 20, 40, 50, 60), 61)).toBe(false);
        // The window slides: 20, 40, 50, 60 and 70 are within one minute.
        expect(locked(after(0, 20, 40, 50, 60, 70), 71)).toBe(true);
    });

    test("one address doesn't lock another", () => {
        expect(locked(after(0, 1, 2, 3, 4), 5, "b")).toBe(false);
    });

    test("after a lock, counting starts again", () => {
        const lockout = after(0, 1, 2, 3, 4);
        lockout.recordWrong("a", NOW + 70_000);

        expect(locked(lockout, 71)).toBe(false);
    });
});
