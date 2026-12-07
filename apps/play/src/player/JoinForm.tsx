import { normaliseName, normalisePhone } from "@lo-quiz/shared";
import { button, CARD, FIELD, INSET, LABEL, NOTICE_BAD } from "@lo-quiz/ui";
import { type FormEvent, useState } from "react";
import { strings } from "../strings";

type Props = {
    /** Returns what went wrong, or null. */
    onJoin: (fullName: string, phone: string) => Promise<string | null>;
};

/**
 * What is wrong with the form, or null. The two ticks come last, so a student fixes their name
 * and number first: being 18 or older, then the agreement. The console checks the name and number again; this only saves a round trip.
 */
export function joinProblem(
    fullName: string,
    phone: string,
    adult: boolean,
    agreed: boolean,
): string | null {
    if (normaliseName(fullName) === null) return strings.errors.invalid_name;
    if (normalisePhone(phone) === null) return strings.errors.invalid_phone;
    if (!adult) return strings.adultNeeded;
    if (!agreed) return strings.agreeNeeded;
    return null;
}

export function JoinForm({ onJoin }: Props) {
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [adult, setAdult] = useState(false);
    const [agreed, setAgreed] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        const found = joinProblem(fullName, phone, adult, agreed);
        if (found) return setProblem(found);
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
            {/* Confirming age and agreeing come before taking part. The points are here, not behind a link, because the
                room's Wi-Fi may have no internet. */}
            <div className={`${INSET} space-y-3 p-3`}>
                <label className="flex cursor-pointer items-start gap-3 font-semibold">
                    <input
                        type="checkbox"
                        name="adult"
                        className="mt-0.5 h-6 w-6 shrink-0 accent-royal"
                        checked={adult}
                        onChange={(e) => setAdult(e.target.checked)}
                    />
                    <span>{strings.adultLabel}</span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 font-semibold">
                    <input
                        type="checkbox"
                        name="agree"
                        className="mt-0.5 h-6 w-6 shrink-0 accent-royal"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                    />
                    <span>{strings.agreeLabel}</span>
                </label>
                <details className="pl-9 text-sm text-mist">
                    <summary className="cursor-pointer font-semibold text-royal">
                        {strings.agreeMore}
                    </summary>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-snug">
                        {strings.agreePoints.map((point) => (
                            <li key={point}>{point}</li>
                        ))}
                    </ul>
                </details>
            </div>
            {problem && (
                <p role="alert" className={NOTICE_BAD}>
                    {problem}
                </p>
            )}
            <button type="submit" disabled={busy} className={`${button("primary", "lg")} w-full`}>
                {strings.join}
            </button>
        </form>
    );
}
