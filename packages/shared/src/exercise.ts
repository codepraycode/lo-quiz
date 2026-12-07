import { z } from "zod";
import { cleanText, fits } from "./text";

// Spec §2.9. They only stop absurd input.
export const EXERCISE_LIMITS = {
    titleLength: 80,
    lessonTopicLength: 120,
    biblePassageLength: 80,
    memoryVerseLength: 500,
    maxLessonNo: 999,
    maxGroups: 100,
} as const;

const text = (max: number) =>
    cleanText.pipe(z.string().refine(fits(max), `At most ${max} characters`));

// An empty form field is stored as nothing.
const optionalText = (max: number) => text(max).transform((value) => value || null);

// Digits only: `Number()` alone would read "" as 0 and accept "1e3".
const wholeNumber = (min: number, max: number) => {
    const message = `A whole number from ${min} to ${max}`;
    return z
        .string()
        .trim()
        .regex(/^\d+$/, message)
        .transform(Number)
        .pipe(z.number().min(min, message).max(max, message));
};

const groupLimit = wholeNumber(1, EXERCISE_LIMITS.maxGroups);

/** An exercise's details as typed into the admin form: every field arrives as text. */
export const exerciseDetailsSchema = z
    .object({
        title: text(EXERCISE_LIMITS.titleLength).pipe(z.string().min(1, "Give it a title")),
        date: z.iso.date("Choose a date"),
        // Not `z.union`: it would replace the number's message with "Invalid input".
        lessonNo: z
            .string()
            .trim()
            .transform((value) => value || null)
            .pipe(wholeNumber(1, EXERCISE_LIMITS.maxLessonNo).nullable()),
        lessonTopic: optionalText(EXERCISE_LIMITS.lessonTopicLength),
        biblePassage: optionalText(EXERCISE_LIMITS.biblePassageLength),
        memoryVerse: optionalText(EXERCISE_LIMITS.memoryVerseLength),
        groupMin: groupLimit,
        groupMax: groupLimit,
    })
    .refine((exercise) => exercise.groupMax >= exercise.groupMin, {
        path: ["groupMax"],
        message: "Can't be below the fewest groups",
        // Zod would otherwise compare the typed text of a number it has already refused.
        when: ({ issues }) => !issues.some(({ path }) => String(path?.[0]).startsWith("group")),
    });
export type ExerciseDetails = z.infer<typeof exerciseDetailsSchema>;
