import {
    defaultGroupName,
    SESSION_LIMITS,
    type SessionSettings,
    sessionSettingsSchema,
} from "@lo-quiz/shared";
import { Segmented, Stepper, Toggle } from "@lo-quiz/ui";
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

/** A label above a control. Not a `<label>`: tapping one of those would press the first button inside. */
function Block({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-ink/80">{label}</span>
            {children}
        </div>
    );
}

// A text box with its label, for the group names.
function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as a child.
        <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-ink/80">{label}</span>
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
            <fieldset
                className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2"
                disabled={disabled}
            >
                <Block label={text.groupCount}>
                    <Stepper
                        name="groupCount"
                        label={text.groupCount}
                        unit={text.groups}
                        min={groupLimits.min}
                        max={groupLimits.max}
                        disabled={started}
                        value={draft.groupCount}
                        onChange={(groupCount) => change({ groupCount })}
                    />
                </Block>
                <Block label={text.assignment}>
                    <Segmented
                        name="assignmentMode"
                        label={text.assignment}
                        value={draft.assignmentMode}
                        options={[
                            { value: "auto", label: text.auto },
                            { value: "self_select", label: text.selfSelect },
                        ]}
                        onChange={(assignmentMode) => change({ assignmentMode })}
                    />
                </Block>
                <Block label={text.reveal}>
                    <Segmented
                        name="revealMode"
                        label={text.reveal}
                        value={draft.revealMode}
                        options={[
                            { value: "answer_and_stats", label: text.answerAndStats },
                            { value: "stats_only", label: text.statsOnly },
                        ]}
                        onChange={(revealMode) => change({ revealMode })}
                    />
                </Block>
                <Block label={text.advance}>
                    <Segmented
                        name="advanceMode"
                        label={text.advance}
                        value={draft.advanceMode}
                        options={[
                            { value: "autopilot", label: text.autopilot },
                            { value: "manual", label: text.manual },
                        ]}
                        onChange={(advanceMode) => change({ advanceMode })}
                    />
                </Block>
                <Block label={text.delay}>
                    <Stepper
                        name="autopilotDelayS"
                        label={text.delay}
                        unit={text.seconds}
                        min={SESSION_LIMITS.minAutopilotDelayS}
                        max={SESSION_LIMITS.maxAutopilotDelayS}
                        disabled={draft.advanceMode === "manual"}
                        value={draft.autopilotDelayS}
                        onChange={(autopilotDelayS) => change({ autopilotDelayS })}
                    />
                </Block>
                <Block label={text.getReady}>
                    <Stepper
                        name="getReadyS"
                        label={text.getReady}
                        unit={text.seconds}
                        min={0}
                        max={SESSION_LIMITS.maxGetReadyS}
                        value={draft.getReadyS}
                        onChange={(getReadyS) => change({ getReadyS })}
                    />
                </Block>
                <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
                    <Toggle
                        name="lateJoining"
                        label={text.lateJoining}
                        checked={draft.lateJoining}
                        onChange={(lateJoining) => change({ lateJoining })}
                    />
                    <Toggle
                        name="tvSound"
                        label={text.tvSound}
                        hint={text.tvSoundHint}
                        checked={draft.tvSound}
                        onChange={(tvSound) => change({ tvSound })}
                    />
                </div>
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
