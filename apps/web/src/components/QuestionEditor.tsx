"use client";

import { answerOptions, QUESTION_CATEGORIES, QUESTION_LIMITS } from "@lo-quiz/shared";
import { BookIcon, button, FIELD, IconField, ScriptureHint, Segmented, Stepper } from "@lo-quiz/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { type Resolver, useFieldArray, useForm, useWatch } from "react-hook-form";
import { uploadImage } from "@/lib/question-image";
import {
    CATEGORY_NAMES,
    checkQuestion,
    playedOptions,
    previewSeconds,
    type QuestionValues,
    TYPE_NAMES,
} from "@/lib/questions";
import { PictureField } from "./PictureField";
import { TvPreview } from "./TvPreview";

const INPUT = FIELD;
const SMALL_BUTTON = button("soft", "sm");
const TYPE_OPTIONS = Object.entries(TYPE_NAMES).map(([value, label]) => ({
    value: value as QuestionValues["type"],
    label,
}));
const CATEGORY_OPTIONS = QUESTION_CATEGORIES.map((value) => ({
    value,
    label: CATEGORY_NAMES[value],
}));

// The shared question rules, in the shape React Hook Form reports errors.
const resolver: Resolver<QuestionValues> = (values) => {
    const { errors } = checkQuestion(values);
    if (!errors) return { values, errors: {} };

    const problem = (message: string) => ({ type: "rule", message });
    return {
        values: {},
        errors: {
            ...(errors.prompt && { prompt: problem(errors.prompt) }),
            ...(errors.correct && { correct: problem(errors.correct) }),
            ...(errors.timeLimitS && { timeLimitS: problem(errors.timeLimitS) }),
            ...(errors.bibleRef && { bibleRef: problem(errors.bibleRef) }),
            ...(errors.options && {
                options: errors.options.map((text) => (text ? { text: problem(text) } : undefined)),
            }),
        },
    };
};

type Props = {
    values: QuestionValues;
    /** The picture it has now, as a link the browser can show. */
    imageUrl: string | null;
    save: (values: QuestionValues, picture?: string | null) => Promise<string | null>;
    /** Asks where a picture may be sent. */
    startUpload: () => Promise<{ url: string; path: string } | null>;
    /** A page to go back to, offered as Cancel and opened after saving. */
    back?: string;
    /** After saving, where there is no page to go back to. */
    onSaved?: () => void;
    /** Offered as Cancel where there is no page to go back to. */
    onCancel?: () => void;
    /** Told of every change, to keep a draft. */
    onChange?: (values: QuestionValues) => void;
    submitLabel?: string;
    /** Where it comes in the quiz, for the preview. */
    number: number;
    total: number;
};

export function QuestionEditor(props: Props) {
    const { values, imageUrl, save, startUpload, back, onSaved, number, total } = props;
    const router = useRouter();
    const [busy, startSaving] = useTransition();
    const [problem, setProblem] = useState<string | null>(null);
    // undefined: left as it is. null: to be removed.
    const [picture, setPicture] = useState<Blob | null | undefined>(undefined);
    const [shrinking, setShrinking] = useState(false);
    const [chosenUrl, setChosenUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!picture) return setChosenUrl(null);
        const url = URL.createObjectURL(picture);
        setChosenUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [picture]);
    const shownUrl = picture === undefined ? imageUrl : chosenUrl;
    const { register, control, handleSubmit, setValue, formState } = useForm<QuestionValues>({
        defaultValues: values,
        resolver,
    });
    const options = useFieldArray({ control, name: "options" });
    // `defaultValues` fills every field, so the watched values are complete.
    const now = useWatch({ control }) as QuestionValues;
    const { errors, isSubmitted } = formState;
    const { onChange } = props;
    useEffect(() => onChange?.(now), [now, onChange]);

    const fixed = now.type === "true_false";
    const scored = now.type !== "poll";
    const shown = playedOptions(now);

    function setCorrect(correct: number | null) {
        setValue("correct", correct, { shouldValidate: isSubmitted });
    }

    function removeOption(index: number) {
        options.remove(index);
        // The tick follows its option.
        if (now.correct === index) setCorrect(null);
        else if (now.correct !== null && now.correct > index) setCorrect(now.correct - 1);
    }

    const submit = handleSubmit((checked) => {
        setProblem(null);
        startSaving(async () => {
            try {
                let path: string | null | undefined = picture === null ? null : undefined;
                if (picture) {
                    const upload = await startUpload();
                    if (!upload || !(await uploadImage(upload.url, picture))) {
                        return setProblem("Couldn't upload the picture. Try again in a minute.");
                    }
                    path = upload.path;
                }
                const failed = await save(checked, path);
                if (failed) setProblem(failed);
                else if (back) router.push(back);
                else onSaved?.();
            } catch {
                // Without this a lost connection would replace the page and what was typed.
                setProblem("Couldn't save. Check your connection and try again.");
            }
        });
    });

    // The time is left empty to use the usual one for the type; the stepper shows whichever applies.
    const usualSeconds = previewSeconds(now.type, "");
    const typedSeconds = Number(now.timeLimitS);
    const customTime = now.timeLimitS.trim() !== "" && Number.isFinite(typedSeconds);
    const shownSeconds = customTime ? typedSeconds : usualSeconds;

    return (
        <div className="space-y-6">
            <TvPreview
                heading={`Question ${number} of ${total}`}
                secondsLeft={previewSeconds(now.type, now.timeLimitS)}
                prompt={now.prompt || "Your question appears here"}
                options={shown.map((text, i) => text || `Option ${answerOptions[i]?.label}`)}
                imageUrl={shownUrl}
                footer="0 of 30 answered"
            />

            <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                    <span className="block font-semibold">Type</span>
                    <Segmented
                        name="type"
                        label="Type"
                        columns="grid-cols-2 sm:grid-cols-4"
                        value={now.type}
                        options={TYPE_OPTIONS}
                        onChange={(type) => {
                            setValue("type", type, { shouldDirty: true });
                            // True and False aren't the options that were ticked before.
                            if (fixed || type === "true_false") setCorrect(null);
                        }}
                    />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                    <span className="block font-semibold">Category</span>
                    <Segmented
                        name="category"
                        label="Category"
                        columns="grid-cols-2 sm:grid-cols-5"
                        value={now.category}
                        options={CATEGORY_OPTIONS}
                        onChange={(category) =>
                            setValue("category", category, { shouldDirty: true })
                        }
                    />
                </div>

                <label className="block space-y-1 sm:col-span-2">
                    <span>Question</span>
                    <textarea
                        className={INPUT}
                        rows={3}
                        aria-invalid={errors.prompt !== undefined}
                        {...register("prompt")}
                    />
                    <Counter text={now.prompt} max={QUESTION_LIMITS.promptLength} />
                    <Problem message={errors.prompt?.message} />
                </label>

                <fieldset className="space-y-3 sm:col-span-2">
                    <legend className="mb-1">
                        {scored ? "Options. Tick the correct one." : "Options"}
                    </legend>
                    {(fixed ? shown : options.fields).map((field, index) => {
                        const label = answerOptions[index]?.label;
                        return (
                            <div key={typeof field === "string" ? field : field.id}>
                                <div className="flex items-center gap-3">
                                    {scored && (
                                        <input
                                            type="radio"
                                            name="correct"
                                            className="size-6 shrink-0 accent-gold"
                                            aria-label={`Option ${label} is correct`}
                                            checked={now.correct === index}
                                            onChange={() => setCorrect(index)}
                                        />
                                    )}
                                    <span className="w-4 shrink-0 font-bold">{label}</span>
                                    {typeof field === "string" ? (
                                        <span className="py-3">{field}</span>
                                    ) : (
                                        <input
                                            className={INPUT}
                                            aria-label={`Option ${label}`}
                                            aria-invalid={Boolean(errors.options?.[index])}
                                            {...register(`options.${index}.text`)}
                                        />
                                    )}
                                    {!fixed &&
                                        options.fields.length > QUESTION_LIMITS.minOptions && (
                                            <button
                                                type="button"
                                                className={SMALL_BUTTON}
                                                aria-label={`Remove option ${label}`}
                                                onClick={() => removeOption(index)}
                                            >
                                                ✕
                                            </button>
                                        )}
                                </div>
                                {!fixed && (
                                    <Problem message={errors.options?.[index]?.text?.message} />
                                )}
                            </div>
                        );
                    })}
                    {!fixed && options.fields.length < QUESTION_LIMITS.maxOptions && (
                        <button
                            type="button"
                            className={SMALL_BUTTON}
                            onClick={() => options.append({ text: "" })}
                        >
                            Add option
                        </button>
                    )}
                    <Problem message={scored ? errors.correct?.message : undefined} />
                </fieldset>

                <PictureField
                    hasPicture={shownUrl !== null}
                    onChange={setPicture}
                    onBusy={setShrinking}
                />

                <div className="space-y-1.5">
                    <span className="block font-semibold">Seconds to answer</span>
                    <Stepper
                        label="Seconds to answer"
                        unit="seconds"
                        step={5}
                        min={QUESTION_LIMITS.minTimeS}
                        max={QUESTION_LIMITS.maxTimeS}
                        invalid={errors.timeLimitS !== undefined}
                        value={shownSeconds}
                        onChange={(seconds) =>
                            setValue("timeLimitS", String(seconds), {
                                shouldDirty: true,
                                shouldValidate: isSubmitted,
                            })
                        }
                    />
                    <span className="flex items-center gap-2 text-sm text-mist">
                        {customTime ? (
                            <>
                                Set by you.
                                <button
                                    type="button"
                                    className="font-semibold text-royal underline"
                                    onClick={() =>
                                        setValue("timeLimitS", "", { shouldDirty: true })
                                    }
                                >
                                    Use the usual {usualSeconds}
                                </button>
                            </>
                        ) : (
                            "The usual time for this type of question."
                        )}
                    </span>
                    <Problem message={errors.timeLimitS?.message} />
                </div>
                <label className="block space-y-1">
                    <span>Bible reference (optional)</span>
                    <IconField icon={<BookIcon />}>
                        <input
                            className={`${INPUT} pl-11`}
                            placeholder="e.g. Romans 8:28"
                            aria-invalid={errors.bibleRef !== undefined}
                            {...register("bibleRef")}
                        />
                    </IconField>
                    <ScriptureHint text={now.bibleRef ?? ""} />
                    <Problem message={errors.bibleRef?.message} />
                </label>

                <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                    <button
                        type="submit"
                        disabled={busy || shrinking}
                        className={button("primary")}
                    >
                        {busy ? "Saving…" : (props.submitLabel ?? "Save question")}
                    </button>
                    {back && (
                        <Link href={back} className={SMALL_BUTTON}>
                            Cancel
                        </Link>
                    )}
                    {props.onCancel && (
                        <button type="button" className={SMALL_BUTTON} onClick={props.onCancel}>
                            Cancel
                        </button>
                    )}
                    <Problem message={problem ?? undefined} />
                </div>
            </form>
        </div>
    );
}

function Problem({ message }: { message: string | undefined }) {
    if (!message) return null;
    return (
        <span role="alert" className="block text-emberink">
            {message}
        </span>
    );
}

// Counted as the rules count: by character, with tone marks joined to their letters.
function Counter({ text, max }: { text: string; max: number }) {
    const length = [...text.normalize("NFC").trim()].length;
    return (
        <span className={`block text-sm ${length > max ? "text-emberink" : "text-mist"}`}>
            {length} of {max} characters
        </span>
    );
}
