import { hostPinSchema } from "@lo-quiz/shared";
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
        <form className="w-full max-w-xs space-y-4" onSubmit={submit} noValidate>
            <label className="block space-y-2">
                <span className="text-lg font-semibold">{title}</span>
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
                <p role="alert" className="text-coral">
                    {message}
                </p>
            )}
            <button type="submit" className={`${PRIMARY} w-full`}>
                {button}
            </button>
        </form>
    );
}
