import type { Clock } from "../game";

/** Time that moves only when a test says so. */
export function fakeClock(start = 1_000_000) {
    let now = start;
    let timers: { at: number; fn: () => void }[] = [];

    const clock: Clock = {
        now: () => now,
        schedule(fn, ms) {
            const timer = { at: now + ms, fn };
            timers.push(timer);
            return () => {
                timers = timers.filter((t) => t !== timer);
            };
        },
    };

    /** Moves time on, running timers as they fall due. */
    function advance(ms: number) {
        const end = now + ms;
        for (;;) {
            const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
            if (!next) break;
            timers = timers.filter((t) => t !== next);
            now = next.at;
            next.fn();
        }
        now = end;
    }

    return { clock, advance, pending: () => timers.length };
}
