import type { PinLockout } from "./pin-lockout";
import type { Settings } from "./store";

const KEY = "hostPinHash";

export type PinCheck = "ok" | "bad_pin" | "locked_out" | "pin_not_set";

/** The host PIN. Only its hash is kept, and wrong tries are limited (spec §4.1). */
export function createHostPin(settings: Settings, lockout: PinLockout, now: () => number) {
    // One check at a time for each address, so a burst of guesses can't slip past the limit.
    const queues = new Map<string, Promise<unknown>>();

    async function checkNow(pin: string, address: string): Promise<PinCheck> {
        if (lockout.isLocked(address, now())) return "locked_out";
        const hash = settings.get(KEY);
        if (hash === null) return "pin_not_set";
        if (await Bun.password.verify(pin, hash)) return "ok";
        lockout.recordWrong(address, now());
        return "bad_pin";
    }

    return {
        isSet: () => settings.get(KEY) !== null,
        async set(pin: string) {
            const hash = await Bun.password.hash(pin, {
                algorithm: "argon2id",
                memoryCost: 19_456,
                timeCost: 2,
            });
            settings.set(KEY, hash);
            // Online joining needs 6 digits (spec §4.5); only the length is remembered.
            const strong = pin.length >= 6;
            settings.set("hostPinStrong", strong ? "yes" : "");
            if (!strong) settings.set("onlineUrl", "");
        },
        check(pin: string, address: string): Promise<PinCheck> {
            const result = (queues.get(address) ?? Promise.resolve()).then(() =>
                checkNow(pin, address),
            );
            queues.set(
                address,
                result.catch(() => {}),
            );
            return result;
        },
    };
}
export type HostPin = ReturnType<typeof createHostPin>;
