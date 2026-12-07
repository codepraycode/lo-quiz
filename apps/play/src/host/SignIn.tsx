import { hostPinSchema } from "@lo-quiz/shared";
import { CARD, NOTICE_BAD } from "@lo-quiz/ui";
import { type FormEvent, useState } from "react";
import { strings } from "../strings";
import { FIELD, PRIMARY } from "./ui";

type Props = {
    title: string;
    button: string;
    problem: string | null;
    onPin: (pin: string) => void;
};

/** Asks for a PIN, to sign in or to set a new one. */
export function PinForm({ title, button, problem, onPin }: Props) {
    const [pin, setPin] = useState("");
    const [invalid, setInvalid] = useState(false);

    function submit(event: FormEvent) {
        event.preventDefault();
        const ok = hostPinSchema.safeParse(pin).success;
        setInvalid(!ok);
        if (ok) onPin(pin);
    }

    const message = invalid ? strings.dashboard.pinFormat : problem;

    return (
        <form className={`${CARD} w-full max-w-xs space-y-5 p-6`} onSubmit={submit} noValidate>
            <label className="block space-y-3">
                <span className="font-display text-lg font-bold">{title}</span>
                <input
                    className={`${FIELD} text-center text-2xl tracking-widest`}
                    name="pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                />
            </label>
            {message && (
                <p role="alert" className={NOTICE_BAD}>
                    {message}
                </p>
            )}
            <button type="submit" className={`${PRIMARY} w-full py-3`}>
                {button}
            </button>
        </form>
    );
}
