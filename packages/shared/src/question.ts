import { z } from "zod";
import { cleanText, fits } from "./text";

/** What differs between the question types (spec §2.2). */
export const QUESTION_TYPE_RULES = {
    multiple_choice: { scored: true, defaultTimeS: 20 },
    true_false: { scored: true, defaultTimeS: 15 },
    poll: { scored: false, defaultTimeS: 20 },
} as const;
export type QuestionType = keyof typeof QUESTION_TYPE_RULES;

export const QUESTION_CATEGORIES = [
    "memory_verse",
    "bible_passage",
    "teaching",
    "application",
    "general",
] as const;
export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

export const QUESTION_LIMITS = {
    minOptions: 2,
    maxOptions: 4,
    promptLength: 160,
    optionLength: 75,
    bibleRefLength: 40,
    minTimeS: 5,
    maxTimeS: 120,
} as const;

/** An answer this long after the deadline still counts (spec §2.5). */
export const ANSWER_GRACE_MS = 250;

export const TRUE_FALSE_OPTIONS = ["True", "False"] as const;

/** The time to play a question for: its own limit, or the type's default. */
export function questionTimeLimitS(type: QuestionType, timeLimitS: number | null): number {
    return timeLimitS ?? QUESTION_TYPE_RULES[type].defaultTimeS;
}

const requiredText = (max: number) =>
    cleanText.pipe(z.string().min(1).refine(fits(max), `At most ${max} characters`));

const shared = {
    category: z.enum(QUESTION_CATEGORIES),
    prompt: requiredText(QUESTION_LIMITS.promptLength),
    // null means "use the type's default".
    timeLimitS: z
        .int()
        .min(QUESTION_LIMITS.minTimeS)
        .max(QUESTION_LIMITS.maxTimeS)
        .nullable()
        .default(null),
    // An empty form field means there is no reference.
    bibleRef: cleanText
        .pipe(z.string().refine(fits(QUESTION_LIMITS.bibleRefLength), "Reference is too long"))
        .nullable()
        .default(null)
        .transform((value) => value || null),
};

const choices = z
    .array(requiredText(QUESTION_LIMITS.optionLength))
    .min(QUESTION_LIMITS.minOptions)
    .max(QUESTION_LIMITS.maxOptions);

// Position of the correct option, counting from 0.
const correctIndex = z.int().min(0);

const currentQuestionSchema = z
    .discriminatedUnion("type", [
        z.object({
            type: z.literal("multiple_choice"),
            ...shared,
            options: choices,
            correctIndex,
        }),
        z.object({
            type: z.literal("true_false"),
            ...shared,
            options: z.tuple([z.literal(TRUE_FALSE_OPTIONS[0]), z.literal(TRUE_FALSE_OPTIONS[1])]),
            correctIndex,
        }),
        z.object({
            type: z.literal("poll"),
            ...shared,
            options: choices,
            correctIndex: z.null().default(null),
        }),
    ])
    .refine(
        (question) =>
            question.correctIndex === null || question.correctIndex < question.options.length,
        { path: ["correctIndex"], message: "The correct answer must be one of the options" },
    );

/**
 * "complete_verse" is no longer a type (it played like multiple choice). Saved games, downloads
 * and stored results may still hold it, so it is read as multiple choice with its old 25 s.
 */
function fromRetiredType(value: unknown): unknown {
    const old = z
        .looseObject({ type: z.literal("complete_verse"), timeLimitS: z.number().nullish() })
        .safeParse(value);
    if (!old.success) return value;
    return { ...old.data, type: "multiple_choice", timeLimitS: old.data.timeLimitS ?? 25 };
}

/** The content of one question, valid for its type (spec §2.2). Images are handled apart. */
export const questionSchema = z.preprocess(fromRetiredType, currentQuestionSchema);
export type Question = z.infer<typeof questionSchema>;
