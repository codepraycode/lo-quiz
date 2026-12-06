import { hostStateSchema, replySchema } from "@lo-quiz/shared";
import { useState } from "react";
import { strings } from "../strings";
import { useChannel } from "../useChannel";
import { PinForm } from "./SignIn";

/** On the laptop only: it may connect without a PIN, just to set one (spec §4.1). */
export function SetPin({ onSet }: { onSet: (pin: string) => void }) {
    const { send } = useChannel("/host", hostStateSchema);
    const [problem, setProblem] = useState<string | null>(null);
    const text = strings.dashboard;

    async function set(pin: string) {
        const reply = replySchema.safeParse(await send("host:setPin", { pin }));
        if (reply.success && reply.data.ok) return onSet(pin);
        const code = reply.success && !reply.data.ok ? reply.data.code : "no_reply";
        setProblem((text.errors as Record<string, string>)[code] ?? strings.errors.other);
    }

    return <PinForm title={text.newPin} button={text.setPin} problem={problem} onPin={set} />;
}
