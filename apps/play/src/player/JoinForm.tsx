import { normaliseName, normalisePhone } from "@lo-quiz/shared";
import { button, CARD, FIELD, LABEL, NOTICE_BAD } from "@lo-quiz/ui";
import { type FormEvent, useState } from "react";
import { strings } from "../strings";

type Props = {
    /** Returns what went wrong, or null. */
    onJoin: (fullName: string, phone: string) => Promise<string | null>;
};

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
        <form
            className={`${CARD} w-full animate-rise space-y-5 p-5 text-left`}
            onSubmit={submit}
            noValidate
        >
            <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold">{strings.player}</h2>
                <p className="text-sm text-mist">{strings.joinIntro}</p>
            </div>
            <label className={LABEL}>
                <span>{strings.fullName}</span>
                <input
                    className={`${FIELD} text-lg`}
                    name="fullName"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                />
            </label>
            <label className={LABEL}>
                <span>{strings.phone}</span>
                <input
                    className={`${FIELD} text-lg`}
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
                <p role="alert" className={NOTICE_BAD}>
                    {problem}
                </p>
            )}
            <button type="submit" disabled={busy} className={`${button("primary", "lg")} w-full`}>
                {strings.join}
            </button>
            <p className="text-center text-xs leading-relaxed text-mist">{strings.joinNotice}</p>
        </form>
    );
}
