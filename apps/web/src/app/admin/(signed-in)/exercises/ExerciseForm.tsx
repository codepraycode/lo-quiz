"use client";

import { EXERCISE_LIMITS } from "@lo-quiz/shared";
import { BookIcon, button, FIELD, IconField, ScriptureHint } from "@lo-quiz/ui";
import { type ReactNode, useActionState, useState } from "react";
import { DateField } from "@/components/DateField";
import { FormStepper } from "@/components/FormStepper";
import type { ExerciseField, ExerciseValues } from "@/lib/exercises";
import type { ExerciseFormState } from "./actions";

const INPUT = FIELD;

type Props = {
    action: (state: ExerciseFormState, form: FormData) => Promise<ExerciseFormState>;
    values: ExerciseValues;
    submitLabel: string;
};

export function ExerciseForm({ action, values, submitLabel }: Props) {
    const [state, submit, busy] = useActionState(action, {
        values,
        errors: {},
        problem: null,
        saved: false,
    });

    // Only these two are watched, to show which Bible references were recognised as you type.
    const [passage, setPassage] = useState(values.biblePassage);
    const [verse, setVerse] = useState(values.memoryVerse);

    // React resets a form after its action, to `defaultValue`: so that must be what was typed.
    const input = (name: ExerciseField) => ({
        id: name,
        name,
        className: INPUT,
        defaultValue: state.values[name],
        "aria-invalid": state.errors[name] !== undefined,
        "aria-describedby": state.errors[name] ? `${name}-error` : undefined,
    });
    // A date box keeps its own value, so it takes everything but `defaultValue`.
    const inputWithoutValue = (name: ExerciseField) => {
        const { defaultValue: _kept, className: _own, ...rest } = input(name);
        return rest;
    };
    const labelled = (name: ExerciseField, label: string) => ({
        name,
        label,
        error: state.errors[name],
    });

    return (
        <form action={submit} className="grid gap-4 sm:grid-cols-2">
            <Field {...labelled("title", "Title")} wide>
                <input {...input("title")} required />
            </Field>
            <Field {...labelled("date", "Date")}>
                <DateField
                    {...inputWithoutValue("date")}
                    defaultValue={state.values.date}
                    required
                />
            </Field>
            <Field {...labelled("lessonNo", "Lesson number (optional)")}>
                <input {...input("lessonNo")} inputMode="numeric" />
            </Field>
            <Field {...labelled("lessonTopic", "Lesson topic (optional)")} wide>
                <input {...input("lessonTopic")} />
            </Field>
            <Field {...labelled("biblePassage", "Bible passage (optional)")} wide>
                <IconField icon={<BookIcon />}>
                    <input
                        {...input("biblePassage")}
                        className={`${INPUT} pl-11`}
                        placeholder="e.g. John 3:16–21"
                        onChange={(event) => setPassage(event.target.value)}
                    />
                </IconField>
                <ScriptureHint text={passage} />
            </Field>
            <Field {...labelled("memoryVerse", "Memory verse (optional)")} wide>
                <textarea
                    {...input("memoryVerse")}
                    className={`${INPUT} font-serif italic`}
                    rows={3}
                    placeholder="e.g. For God so loved the world… (John 3:16)"
                    onChange={(event) => setVerse(event.target.value)}
                />
                <ScriptureHint text={verse} />
            </Field>
            <Field {...labelled("groupMin", "Fewest groups")}>
                <FormStepper
                    key={state.values.groupMin}
                    id="groupMin"
                    name="groupMin"
                    label="Fewest groups"
                    unit="groups"
                    min={1}
                    max={EXERCISE_LIMITS.maxGroups}
                    initial={Number(state.values.groupMin) || 1}
                    invalid={state.errors.groupMin !== undefined}
                />
            </Field>
            <Field {...labelled("groupMax", "Most groups")}>
                <FormStepper
                    key={state.values.groupMax}
                    id="groupMax"
                    name="groupMax"
                    label="Most groups"
                    unit="groups"
                    min={1}
                    max={EXERCISE_LIMITS.maxGroups}
                    initial={Number(state.values.groupMax) || 1}
                    invalid={state.errors.groupMax !== undefined}
                />
            </Field>

            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <button type="submit" disabled={busy} className={button("primary")}>
                    {busy ? "Saving…" : submitLabel}
                </button>
                {state.saved && !busy && <p role="status">Saved.</p>}
                {state.problem && (
                    <p role="alert" className="text-emberink">
                        {state.problem}
                    </p>
                )}
                {Object.keys(state.errors).length > 0 && (
                    <p role="alert" className="text-emberink">
                        Not saved. Check the fields marked above.
                    </p>
                )}
            </div>
        </form>
    );
}

type FieldProps = {
    name: ExerciseField;
    label: string;
    error: string | undefined;
    wide?: boolean;
    children: ReactNode;
};

function Field({ name, label, error, wide, children }: FieldProps) {
    return (
        <div className={`space-y-1 ${wide ? "sm:col-span-2" : ""}`}>
            <label htmlFor={name} className="block">
                {label}
            </label>
            {children}
            {error && (
                <p id={`${name}-error`} className="text-emberink">
                    {error}
                </p>
            )}
        </div>
    );
}
