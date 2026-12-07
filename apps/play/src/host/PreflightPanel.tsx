import { preflightReplySchema } from "@lo-quiz/shared";
import { useEffect, useState } from "react";
import { strings } from "../strings";
import { PANEL } from "./ui";

type Send = (event: string, payload?: object) => Promise<unknown>;

/** What is wrong with this laptop before a game, if anything (spec §5.2). */
export function PreflightPanel({ send }: { send: Send }) {
    const [warnings, setWarnings] = useState<string[]>([]);

    // Asked each time the setup screen opens, as memory and the network change.
    useEffect(() => {
        send("host:preflight").then((reply) => {
            const parsed = preflightReplySchema.safeParse(reply);
            if (parsed.success && parsed.data.ok) setWarnings(parsed.data.warnings);
        });
    }, [send]);

    return <PreflightView warnings={warnings} />;
}

export function PreflightView({ warnings }: { warnings: string[] }) {
    if (warnings.length === 0) return null;
    return (
        <section className={`${PANEL} space-y-2`}>
            <h2 className="font-display text-lg font-bold text-goldink">
                {strings.dashboard.preflightHeading}
            </h2>
            {warnings.map((warning) => (
                <p key={warning} role="alert" className="text-goldink">
                    {warning}
                </p>
            ))}
        </section>
    );
}
