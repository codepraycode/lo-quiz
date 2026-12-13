import { replySchema, type SignalLevel, signalLevel } from "@lo-quiz/shared";
import { useEffect, useState } from "react";
import type { Channel } from "./useChannel";

const EVERY_MS = 5000;

/** The bars between this phone and the laptop, from how fast it replies. */
export function useSignal(send: Channel<unknown>["send"], connected: boolean): SignalLevel {
    const [level, setLevel] = useState<SignalLevel>(0);

    useEffect(() => {
        if (!connected) return setLevel(0);
        let stopped = false;
        const measure = async () => {
            // A phone in a pocket needn't keep asking.
            if (document.hidden) return;
            const started = Date.now();
            const reply = replySchema.safeParse(await send("net:ping", {}, 3000));
            const took = reply.success && reply.data.ok ? Date.now() - started : null;
            if (!stopped) setLevel(signalLevel(took, "local"));
        };
        measure();
        const timer = setInterval(measure, EVERY_MS);
        return () => {
            stopped = true;
            clearInterval(timer);
        };
    }, [send, connected]);

    return level;
}
