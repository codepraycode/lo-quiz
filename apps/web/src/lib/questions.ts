// What the question editor needs between the form, the shared rules and the `question` table.
import {
    QUESTION_CATEGORIES,
    QUESTION_LIMITS,
    QUESTION_TYPE_RULES,
    type Question,
    type QuestionCategory,
    type QuestionType,
    questionSchema,
    questionTimeLimitS,
    TRUE_FALSE_OPTIONS,
} from "@lo-quiz/shared";
import { z } from "zod";

export const TYPE_NAMES: Record<QuestionType, string> = {
    multiple_choice: "Multiple choice",
    true_false: "True or false",
    complete_verse: "Complete the verse",
    poll: "Poll (not scored)",
};

export const CATEGORY_NAMES: Record<QuestionCategory, string> = {
    memory_verse: "Memory verse",
    bible_passage: "Bible passage",
    teaching: "Teaching",
    application: "Application",
    general: "General",
};

const TYPES = Object.keys(QUESTION_TYPE_RULES) as [QuestionType, ...QuestionType[]];

/**
 * What the form holds. It reaches the server from a browser, so this checks its shape;
 * the question's own rules are `questionSchema`'s.
 */
export const questionValuesSchema = z.object({
    type: z.enum(TYPES),
    category: z.enum(QUESTION_CATEGORIES),
    prompt: z.string().max(2000),
    // Kept while "True or false" is chosen, so switching back loses nothing.
    options: z
        .array(z.object({ text: z.string().max(1000) }))
        .min(QUESTION_LIMITS.minOptions)
        .max(QUESTION_LIMITS.maxOptions),
    correct: z.int().nullable(),
    timeLimitS: z.string().max(10),
    bibleRef: z.string().max(200),
});
export type QuestionValues = z.infer<typeof questionValuesSchema>;

const blankOptions = () => Array.from({ length: QUESTION_LIMITS.maxOptions }, () => ({ text: "" }));

export const newQuestion = (): QuestionValues => ({
    type: "multiple_choice",
    category: "general",
    prompt: "",
    options: blankOptions(),
    correct: null,
    timeLimitS: "",
    bibleRef: "",
});

/** The options as they will be played. */
export function playedOptions({ type, options }: Pick<QuestionValues, "type" | "options">) {
    return type === "true_false" ? [...TRUE_FALSE_OPTIONS] : options.map((option) => option.text);
}

// Empty means the type's default; anything but digits is refused.
function readTime(text: string): number | null {
    const trimmed = text.trim();
    if (!trimmed) return null;
    return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** The seconds the TV would count down from, for the preview. */
export function previewSeconds(type: QuestionType, text: string): number {
    const time = readTime(text);
    return questionTimeLimitS(type, Number.isNaN(time) ? null : time);
}

export type QuestionErrors = {
    prompt?: string;
    options?: (string | undefined)[];
    correct?: string;
    timeLimitS?: string;
    bibleRef?: string;
};

export function checkQuestion(
    values: QuestionValues,
): { question: Question; errors: null } | { question: null; errors: QuestionErrors } {
    const parsed = questionSchema.safeParse({
        type: values.type,
        category: values.category,
        prompt: values.prompt,
        options: playedOptions(values),
        correctIndex: values.type === "poll" ? null : values.correct,
        timeLimitS: readTime(values.timeLimitS),
        bibleRef: values.bibleRef,
    });
    if (parsed.success) return { question: parsed.data, errors: null };

    const errors: QuestionErrors = {};
    for (const { path, code, message } of parsed.error.issues) {
        const [field, index] = path;
        const empty = code === "too_small";
        if (field === "prompt") errors.prompt ??= empty ? "Write the question" : message;
        if (field === "options" && typeof index === "number") {
            errors.options ??= [];
            errors.options[index] ??= empty ? "Write this option, or remove it" : message;
        }
        if (field === "correctIndex") errors.correct = "Choose the correct answer";
        if (field === "timeLimitS") {
            const { minTimeS, maxTimeS } = QUESTION_LIMITS;
            errors.timeLimitS = `A whole number from ${minTimeS} to ${maxTimeS}, or leave it empty`;
        }
        if (field === "bibleRef") errors.bibleRef ??= message;
    }
    return { question: null, errors };
}

/** The columns the editor writes. Status, position, image and submitter are left alone. */
export function toQuestionRow(question: Question) {
    return {
        type: question.type,
        category: question.category,
        prompt: question.prompt,
        options: [...question.options],
        correct_index: question.correctIndex,
        time_limit_s: question.timeLimitS,
        bible_ref: question.bibleRef,
    };
}

// The database only allows these values; the generated types just say "string".
const storedSchema = z.object({
    type: z.enum(TYPES),
    category: z.enum(QUESTION_CATEGORIES),
    prompt: z.string(),
    options: z.array(z.string()),
    correct_index: z.number().nullable(),
    time_limit_s: z.number().nullable(),
    bible_ref: z.string().nullable(),
});

export function toQuestionValues(row: unknown): QuestionValues {
    const stored = storedSchema.parse(row);
    return {
        type: stored.type,
        category: stored.category,
        prompt: stored.prompt,
        options:
            stored.type === "true_false"
                ? blankOptions()
                : stored.options.map((text) => ({ text })),
        correct: stored.correct_index,
        timeLimitS: stored.time_limit_s?.toString() ?? "",
        bibleRef: stored.bible_ref ?? "",
    };
}
