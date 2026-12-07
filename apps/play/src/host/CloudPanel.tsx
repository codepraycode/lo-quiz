import { type ActivationReply, activationReplySchema } from "@lo-quiz/shared";
import { type FormEvent, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, FIELD, PANEL } from "./ui";

type Send = (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
type Status = Extract<ActivationReply, { ok: true }>;

// Longer than the console waits for the cloud.
const WAIT_MS = 20_000;

/** Whether this laptop is activated, and the form that activates it. */
export function CloudPanel({ send }: { send: Send }) {
    const [status, setStatus] = useState<Status | null>(null);
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState<string | null>(null);
    const text = strings.dashboard;

    useEffect(() => {
        send("host:activation").then((raw) => {
            const reply = activationReplySchema.safeParse(raw);
            if (reply.success && reply.data.ok) setStatus(reply.data);
        });
    }, [send]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setFailed(null);
        const reply = activationReplySchema.safeParse(
            await send("host:activate", { code }, WAIT_MS),
        );
        setBusy(false);
        if (reply.success && reply.data.ok) {
            setStatus(reply.data);
            if (reply.data.problems.length === 0) setCode("");
            return;
        }
        const errorCode = reply.success && !reply.data.ok ? reply.data.code : "no_reply";
        setFailed((text.errors as Record<string, string>)[errorCode] ?? strings.errors.other);
    }

    if (!status) return null;
    return <CloudView {...{ status, code, setCode, busy, failed, submit }} />;
}

type ViewProps = {
    status: Status;
    code: string;
    setCode: (code: string) => void;
    busy: boolean;
    failed: string | null;
    submit: (event: FormEvent) => void;
};

export function CloudView({ status, code, setCode, busy, failed, submit }: ViewProps) {
    const text = strings.dashboard;
    const problems = failed ? [failed] : status.problems;

    return (
        <details className={PANEL}>
            <summary className="cursor-pointer text-lg font-semibold">
                {text.cloud}
                <span className="block text-sm font-normal opacity-70">
                    {status.activated ? text.activated : text.notActivated}
                </span>
            </summary>
            <form className="space-y-3 pt-3" onSubmit={submit}>
                <p className="text-sm opacity-70">
                    {status.activated ? text.activateAgain : text.activateHelp}
                </p>
                <div className="flex items-end gap-2">
                    <label className="flex-1 space-y-1">
                        <span className="text-sm opacity-70">{text.code}</span>
                        <input
                            className={`${FIELD} font-mono uppercase tracking-widest`}
                            name="code"
                            autoComplete="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            maxLength={20}
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                        />
                    </label>
                    <button type="submit" className={BUTTON} disabled={busy || !code.trim()}>
                        {busy ? text.activating : text.activate}
                    </button>
                </div>
                {problems.map((problem) => (
                    <p key={problem} role="alert" className="text-coral">
                        {problem}
                    </p>
                ))}
                {status.warnings.map((warning) => (
                    <p key={warning} className="text-gold">
                        {warning}
                    </p>
                ))}
            </form>
        </details>
    );
}
