import { useEffect, useState } from "react";

// The offset includes the time the laptop's message took to arrive, so this much extra is
// not another second. Without it a 3 second countdown starts at 4.
const LATE_MS = 250;

/** Whole seconds until `until` on the laptop's clock. 0 only once it has really passed. */
export function secondsLeft(until: number, clockOffset: number, now = Date.now()): number {
    const ms = until - (now + clockOffset);
    return ms <= 0 ? 0 : Math.max(1, Math.ceil((ms - LATE_MS) / 1000));
}

export function useSecondsLeft(until: number, clockOffset: number): number {
    const [, tick] = useState(0);
    useEffect(() => {
        const timer = setInterval(() => tick((n) => n + 1), 200);
        return () => clearInterval(timer);
    }, []);
    return secondsLeft(until, clockOffset);
}
