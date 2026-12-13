import { type CloudReply, cloudReplySchema } from "@lo-quiz/shared";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, FIELD, PANEL } from "./ui";

type Send = (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
type Status = Extract<CloudReply, { ok: true }>;
type Busy = "activating" | "checking" | null;

// Longer than the console waits for the cloud, even for activating and then checking.
const WAIT_MS = 35_000;

/** What the cloud thinks of this laptop, and the form that activates it. */
type Props = {
    send: Send;
    /** Changes when the cloud may have answered again, elsewhere on the page. */
    seen: number;
    /** After the cloud has been asked, as what it allows may be different. */
    onChange: () => void;
};

export function CloudPanel({ send, seen, onChange }: Props) {
    const [status, setStatus] = useState<Status | null>(null);
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState<Busy>(null);
    const [failed, setFailed] = useState<string | null>(null);
    const text = strings.dashboard;

    /** The new status, or null after saying why there is none. */
    const ask = useCallback(
        async (event: string, payload?: object) => {
            setFailed(null);
            const reply = cloudReplySchema.safeParse(await send(event, payload, WAIT_MS));
            if (reply.success && reply.data.ok) {
                setStatus(reply.data);
                return reply.data;
            }
            const errorCode = reply.success && !reply.data.ok ? reply.data.code : "no_reply";
            const errors = strings.dashboard.errors as Record<string, string>;
            setFailed(errors[errorCode] ?? strings.errors.other);
            return null;
        },
        [send],
    );

    // biome-ignore lint/correctness/useExhaustiveDependencies: `seen` asks again.
    useEffect(() => {
        ask("host:cloud");
    }, [ask, seen]);

    async function activate(event: FormEvent) {
        event.preventDefault();
        setBusy("activating");
        const reply = await ask("host:activate", { code });
        setBusy(null);
        onChange();
        if (reply?.activated && reply.problems.length === 0) setCode("");
    }

    async function check() {
        setBusy("checking");
        await ask("host:checkCloud");
        setBusy(null);
        onChange();
    }

    if (!status) return failed ? <p className={PANEL}>{`${text.cloud}: ${failed}`}</p> : null;
    return <CloudView {...{ status, code, setCode, busy, failed, activate, check }} />;
}

type ViewProps = {
    status: Status;
    code: string;
    setCode: (code: string) => void;
    busy: Busy;
    failed: string | null;
    activate: (event: FormEvent) => void;
    check: () => void;
};

export function CloudView({ status, code, setCode, busy, failed, activate, check }: ViewProps) {
    const text = strings.dashboard;
    const blocked = status.activated && !status.usable;
    // Why it is blocked comes last, after why a try just now failed.
    const reason = blocked ? status.problems[status.problems.length - 1] : undefined;
    const summary = status.activated ? (reason ?? text.activated) : text.notActivated;
    // The heading already says the reason, so don't repeat it below.
    const problems = failed ? [failed] : status.problems.filter((problem) => problem !== reason);

    return (
        <section className={PANEL}>
            {/* An update must be seen without opening anything. */}
            {status.updateUrl && (
                <p className="mb-3 text-goldink">
                    {text.updateAvailable}{" "}
                    <a
                        className="underline"
                        href={status.updateUrl}
                        target="_blank"
                        rel="noreferrer"
                    >
                        {text.getUpdate}
                    </a>
                </p>
            )}
            <details>
                <summary className="cursor-pointer font-display text-lg font-bold">
                    {text.cloud}
                    <span
                        className={`block text-sm font-normal ${
                            blocked ? "text-emberink" : "text-mist"
                        }`}
                    >
                        {summary}
                    </span>
                </summary>
                <div className="space-y-3 pt-3">
                    {status.activated && (
                        <button
                            type="button"
                            className={BUTTON}
                            onClick={check}
                            disabled={busy !== null}
                        >
                            {busy === "checking" ? text.checking : text.checkCloud}
                        </button>
                    )}
                    {/* A revoked laptop can't be activated again. */}
                    {!status.revoked && (
                        <form className="space-y-3" onSubmit={activate}>
                            {/* A blocked laptop's heading already says what to do. */}
                            {!blocked && (
                                <p className="text-sm text-mist">
                                    {status.activated ? text.activateAgain : text.activateHelp}
                                </p>
                            )}
                            <div className="flex items-end gap-2">
                                <label className="flex-1 space-y-1">
                                    <span className="text-sm text-mist">{text.code}</span>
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
                                <button
                                    type="submit"
                                    className={BUTTON}
                                    disabled={busy !== null || !code.trim()}
                                >
                                    {busy === "activating" ? text.activating : text.activate}
                                </button>
                            </div>
                        </form>
                    )}
                    {problems.map((problem) => (
                        <p key={problem} role="alert" className="text-emberink">
                            {problem}
                        </p>
                    ))}
                    {status.warnings.map((warning) => (
                        <p key={warning} className="text-goldink">
                            {warning}
                        </p>
                    ))}
                </div>
            </details>
        </section>
    );
}
