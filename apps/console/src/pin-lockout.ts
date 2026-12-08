// 5 wrong PINs from one address in a minute lock that address for 60 s (spec §4.1).

export const PIN_LOCKOUT = { maxWrong: 5, windowMs: 60_000, lockMs: 60_000 } as const;

/** Remembers wrong tries per address. The caller gives the time. */
export function createPinLockout() {
    const wrong = new Map<string, number[]>();
    const lockedUntil = new Map<string, number>();

    return {
        isLocked: (address: string, now: number) => now < (lockedUntil.get(address) ?? 0),

        /** Call for a wrong PIN, and only while not locked. */
        recordWrong(address: string, now: number) {
            // A correct PIN doesn't clear these: people can share one address (through the online tunnel).
            const recent = (wrong.get(address) ?? []).filter(
                (at) => now - at < PIN_LOCKOUT.windowMs,
            );
            recent.push(now);

            if (recent.length < PIN_LOCKOUT.maxWrong) {
                wrong.set(address, recent);
            } else {
                wrong.delete(address);
                lockedUntil.set(address, now + PIN_LOCKOUT.lockMs);
            }
        },
    };
}
export type PinLockout = ReturnType<typeof createPinLockout>;
