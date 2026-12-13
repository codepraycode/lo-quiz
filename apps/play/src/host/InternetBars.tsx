import { internetReplySchema, type SignalLevel } from "@lo-quiz/shared";
import { useEffect, useState } from "react";
import { SignalBars } from "../components/SignalBars";
import { strings } from "../strings";

const EVERY_MS = 10_000;

/** How well the laptop reaches the cloud. Nothing is shown until it has been measured. */
export function InternetBars({ send }: { send: (event: string) => Promise<unknown> }) {
    const [level, setLevel] = useState<SignalLevel | null>(null);

    useEffect(() => {
        const ask = async () => {
            const reply = internetReplySchema.safeParse(await send("host:internet"));
            if (reply.success && reply.data.ok) setLevel(reply.data.level);
        };
        ask();
        const timer = setInterval(ask, EVERY_MS);
        return () => clearInterval(timer);
    }, [send]);

    return level === null ? null : <SignalBars level={level} label={strings.dashboard.internet} />;
}
