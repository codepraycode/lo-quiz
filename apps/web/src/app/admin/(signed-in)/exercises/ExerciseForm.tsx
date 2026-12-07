"use client";

import { EXERCISE_LIMITS } from "@lo-quiz/shared";
import { type ReactNode, useActionState } from "react";
import type { ExerciseField, ExerciseValues } from "@/lib/exercises";
import type { ExerciseFormState } from "./actions";

const INPUT = "w-full rounded-lg border border-white/25 bg-white/10 px-3 py-3 [color-scheme:dark]";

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

    // React resets a form after its action, to `defaultValue`: so that must be what was typed.
    const input = (name: ExerciseField) => ({
        id: name,
        name,
        className: INPUT,
        defaultValue: state.values[name],
        "aria-invalid": state.errors[name] !== undefined,
        "aria-describedby": state.errors[name] ? `${name}-error` : undefined,
    });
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
                <input {...input("date")} type="date" required />
            </Field>
            <Field {...labelled("lessonNo", "Lesson number (optional)")}>
                <input {...input("lessonNo")} inputMode="numeric" />
            </Field>
            <Field {...labelled("lessonTopic", "Lesson topic (optional)")} wide>
                <input {...input("lessonTopic")} />
            </Field>
            <Field {...labelled("biblePassage", "Bible passage (optional)")} wide>
                <input {...input("biblePassage")} />
            </Field>
            <Field {...labelled("memoryVerse", "Memory verse (optional)")} wide>
                <textarea {...input("memoryVerse")} rows={3} />
            </Field>
            <Field {...labelled("groupMin", "Fewest groups")}>
                <input
                    {...input("groupMin")}
                    type="number"
                    min={1}
                    max={EXERCISE_LIMITS.maxGroups}
                    required
                />
            </Field>
            <Field {...labelled("groupMax", "Most groups")}>
                <input
                    {...input("groupMax")}
                    type="number"
                    min={1}
                    max={EXERCISE_LIMITS.maxGroups}
                    required
                />
            </Field>

            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-gold px-5 py-3 font-bold text-night disabled:opacity-60"
                >
                    {busy ? "Saving…" : submitLabel}
                </button>
                {state.saved && !busy && <p role="status">Saved.</p>}
                {state.problem && (
                    <p role="alert" className="text-coral">
                        {state.problem}
                    </p>
                )}
                {Object.keys(state.errors).length > 0 && (
                    <p role="alert" className="text-coral">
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
                <p id={`${name}-error`} className="text-coral">
                    {error}
                </p>
            )}
        </div>
    );
}
