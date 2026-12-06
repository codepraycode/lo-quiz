import { normaliseName, normalisePhone } from "@lo-quiz/shared";
import { type FormEvent, useState } from "react";
import { strings } from "../strings";

type Props = {
    /** Returns what went wrong, or null. */
    onJoin: (fullName: string, phone: string) => Promise<string | null>;
};

const FIELD = "w-full rounded-xl border-2 border-white/20 bg-white/10 px-4 py-3 text-lg";

export function JoinForm({ onJoin }: Props) {
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        // The console checks again: this only saves a round trip.
        if (normaliseName(fullName) === null) return setProblem(strings.errors.invalid_name);
        if (normalisePhone(phone) === null) return setProblem(strings.errors.invalid_phone);
        setBusy(true);
        setProblem(await onJoin(fullName, phone));
        setBusy(false);
    }

    return (
        <form className="w-full space-y-4 text-left" onSubmit={submit} noValidate>
            <h2 className="text-center text-xl font-semibold">{strings.player}</h2>
            <label className="block space-y-1">
                <span>{strings.fullName}</span>
                <input
                    className={FIELD}
                    name="fullName"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                />
            </label>
            <label className="block space-y-1">
                <span>{strings.phone}</span>
                <input
                    className={FIELD}
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0803 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                />
            </label>
            {problem && (
                <p role="alert" className="text-coral">
                    {problem}
                </p>
            )}
            <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gold py-4 text-lg font-bold text-night disabled:opacity-60"
            >
                {strings.join}
            </button>
        </form>
    );
}
