import {
    defaultGroupName,
    SESSION_LIMITS,
    type SessionSettings,
    sessionSettingsSchema,
} from "@lo-quiz/shared";
import { type FormEvent, type ReactNode, useState } from "react";
import { strings } from "../strings";
import { FIELD, PRIMARY, type Run } from "./ui";

type Props = {
    settings: SessionSettings;
    groupLimits: { min: number; max: number };
    /** The number of groups is fixed once the game has started. */
    started: boolean;
    disabled: boolean;
    run: Run;
};

function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as a child.
        <label className="block space-y-1">
            <span className="text-sm text-mist">{label}</span>
            {children}
        </label>
    );
}

export function SettingsForm({ settings, groupLimits, started, disabled, run }: Props) {
    const [draft, setDraft] = useState(settings);
    const [problem, setProblem] = useState<string | null>(null);
    const text = strings.dashboard;
    const change = (part: Partial<SessionSettings>) => setDraft((d) => ({ ...d, ...part }));
    const numbers = (from: number, to: number) =>
        Array.from({ length: to - from + 1 }, (_, i) => from + i);

    function submit(event: FormEvent) {
        event.preventDefault();
        // `host:configure` replaces all the settings, so all of them are sent.
        const chosen = { ...draft, groupNames: draft.groupNames.slice(0, draft.groupCount) };
        const parsed = sessionSettingsSchema(groupLimits).safeParse(chosen);
        if (!parsed.success) {
            return setProblem(parsed.error.issues[0]?.message ?? strings.errors.other);
        }
        setProblem(null);
        run("host:configure", { settings: chosen });
    }

    return (
        <form onSubmit={submit} noValidate>
            <fieldset className="grid gap-3 sm:grid-cols-2" disabled={disabled}>
                <Field label={text.groupCount}>
                    <select
                        className={FIELD}
                        name="groupCount"
                        disabled={started}
                        value={draft.groupCount}
                        onChange={(e) => change({ groupCount: Number(e.target.value) })}
                    >
                        {numbers(groupLimits.min, groupLimits.max).map((n) => (
                            <option key={n} value={n}>
                                {n}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label={text.assignment}>
                    <select
                        className={FIELD}
                        name="assignmentMode"
                        value={draft.assignmentMode}
                        onChange={(e) =>
                            change({
                                assignmentMode: e.target.value as SessionSettings["assignmentMode"],
                            })
                        }
                    >
                        <option value="auto">{text.auto}</option>
                        <option value="self_select">{text.selfSelect}</option>
                    </select>
                </Field>
                <Field label={text.reveal}>
                    <select
                        className={FIELD}
                        name="revealMode"
                        value={draft.revealMode}
                        onChange={(e) =>
                            change({
                                revealMode: e.target.value as SessionSettings["revealMode"],
                            })
                        }
                    >
                        <option value="answer_and_stats">{text.answerAndStats}</option>
                        <option value="stats_only">{text.statsOnly}</option>
                    </select>
                </Field>
                <Field label={text.advance}>
                    <select
                        className={FIELD}
                        name="advanceMode"
                        value={draft.advanceMode}
                        onChange={(e) =>
                            change({
                                advanceMode: e.target.value as SessionSettings["advanceMode"],
                            })
                        }
                    >
                        <option value="autopilot">{text.autopilot}</option>
                        <option value="manual">{text.manual}</option>
                    </select>
                </Field>
                <Field label={text.delay}>
                    <input
                        className={FIELD}
                        name="autopilotDelayS"
                        type="number"
                        min={SESSION_LIMITS.minAutopilotDelayS}
                        max={SESSION_LIMITS.maxAutopilotDelayS}
                        disabled={draft.advanceMode === "manual"}
                        value={draft.autopilotDelayS}
                        onChange={(e) => change({ autopilotDelayS: Number(e.target.value) })}
                    />
                </Field>
                <Field label={text.getReady}>
                    <select
                        className={FIELD}
                        name="getReadyS"
                        value={draft.getReadyS}
                        onChange={(e) => change({ getReadyS: Number(e.target.value) })}
                    >
                        {numbers(0, SESSION_LIMITS.maxGetReadyS).map((n) => (
                            <option key={n} value={n}>
                                {n}
                            </option>
                        ))}
                    </select>
                </Field>
                <label className="flex items-center gap-2 sm:col-span-2">
                    <input
                        type="checkbox"
                        name="lateJoining"
                        className="h-5 w-5"
                        checked={draft.lateJoining}
                        onChange={(e) => change({ lateJoining: e.target.checked })}
                    />
                    {text.lateJoining}
                </label>
                <label className="flex items-center gap-2 sm:col-span-2">
                    <input
                        type="checkbox"
                        name="tvSound"
                        className="h-5 w-5"
                        checked={draft.tvSound}
                        onChange={(e) => change({ tvSound: e.target.checked })}
                    />
                    {text.tvSound}
                </label>
                {numbers(0, draft.groupCount - 1).map((index) => (
                    <Field key={index} label={defaultGroupName(index)}>
                        <input
                            className={FIELD}
                            name={`groupName${index}`}
                            maxLength={SESSION_LIMITS.groupNameLength}
                            placeholder={defaultGroupName(index)}
                            value={draft.groupNames[index] ?? ""}
                            onChange={(e) => {
                                const names = numbers(0, draft.groupCount - 1).map(
                                    (i) => draft.groupNames[i] ?? "",
                                );
                                names[index] = e.target.value;
                                change({ groupNames: names });
                            }}
                        />
                    </Field>
                ))}
                {problem && (
                    <p role="alert" className="text-emberink sm:col-span-2">
                        {problem}
                    </p>
                )}
                <button type="submit" className={`${PRIMARY} sm:col-span-2`}>
                    {text.saveSettings}
                </button>
            </fieldset>
        </form>
    );
}
