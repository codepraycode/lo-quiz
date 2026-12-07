import {
    defaultGroupName,
    SESSION_LIMITS,
    type SessionSettings,
    sessionSettingsSchema,
} from "@lo-quiz/shared";
import { Segmented, Stepper, Toggle } from "@lo-quiz/ui";
import { type FormEvent, type ReactNode, useState } from "react";
import { strings } from "../strings";
import { PRIMARY, type Run } from "./ui";

// These grids count how many columns fit in the room they are given (not the screen), so the form
// looks right in a narrow column on a laptop as well as full width on a phone.
const STEPPERS =
    "grid items-start gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,12.5rem),1fr))]";
const CHOICES =
    "grid items-start gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))]";
const NAMES = "grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))]";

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

/** A titled group of settings. */
function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-4">
            <h3 className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-goldink after:h-px after:flex-1 after:bg-ink/10">
                {title}
            </h3>
            {children}
        </section>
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

    const names = numbers(0, draft.groupCount - 1);
    const setName = (index: number, name: string) =>
        change({
            groupNames: names.map((i) => (i === index ? name : (draft.groupNames[i] ?? ""))),
        });

    return (
        <form onSubmit={submit} noValidate>
            <fieldset className="space-y-7" disabled={disabled}>
                <Section title={text.groupsSection}>
                    <div className={STEPPERS}>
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
                    </div>
                    <div className={CHOICES}>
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
                    </div>
                    <div className="space-y-2">
                        <div>
                            <p className="text-sm font-semibold text-ink/80">{text.groupNames}</p>
                            <p className="text-xs text-mist">{text.groupNamesHint}</p>
                        </div>
                        <ul className={NAMES}>
                            {names.map((index) => {
                                const usual = defaultGroupName(index);
                                const shown = (draft.groupNames[index] ?? "").trim();
                                const renamed = shown !== "" && shown !== usual;
                                return (
                                    <li
                                        key={usual}
                                        className="flex items-center gap-2.5 rounded-xl border border-ink/15 bg-white p-1.5 pr-2 shadow-card transition focus-within:border-royal-bright focus-within:ring-4 focus-within:ring-royal-bright/15"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-lg font-bold transition-colors ${
                                                renamed
                                                    ? "bg-royal text-white"
                                                    : "bg-royal/10 text-royal"
                                            }`}
                                        >
                                            {String.fromCharCode(65 + index)}
                                        </span>
                                        <input
                                            className="min-w-0 flex-1 bg-transparent py-1.5 font-semibold placeholder:font-normal placeholder:text-mist/70 focus:outline-none"
                                            name={`groupName${index}`}
                                            aria-label={usual}
                                            maxLength={SESSION_LIMITS.groupNameLength}
                                            placeholder={usual}
                                            value={draft.groupNames[index] ?? ""}
                                            onChange={(e) => setName(index, e.target.value)}
                                        />
                                        {renamed && (
                                            <button
                                                type="button"
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-mist transition hover:bg-sand hover:text-ink"
                                                aria-label={text.keepUsualName(usual)}
                                                onClick={() => setName(index, "")}
                                            >
                                                <span aria-hidden="true">✕</span>
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </Section>

                <Section title={text.questionsSection}>
                    <div className={CHOICES}>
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
                    </div>
                    <div className={STEPPERS}>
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
                    </div>
                </Section>

                <Section title={text.roomSection}>
                    <div className={CHOICES}>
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
                </Section>

                {problem && (
                    <p role="alert" className="text-emberink">
                        {problem}
                    </p>
                )}
                <button type="submit" className={`${PRIMARY} w-full`}>
                    {text.saveSettings}
                </button>
            </fieldset>
        </form>
    );
}
