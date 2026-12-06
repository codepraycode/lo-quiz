import { useEffect, useState } from "react";

/** Whole seconds until `until` on the laptop's clock, never below 0. */
export function secondsLeft(until: number, clockOffset: number, now = Date.now()): number {
    return Math.max(0, Math.ceil((until - (now + clockOffset)) / 1000));
}

export function useSecondsLeft(until: number, clockOffset: number): number {
    const [, tick] = useState(0);
    useEffect(() => {
        const timer = setInterval(() => tick((n) => n + 1), 200);
        return () => clearInterval(timer);
    }, []);
    return secondsLeft(until, clockOffset);
}
