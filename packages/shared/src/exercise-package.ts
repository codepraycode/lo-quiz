import { z } from "zod";
import { questionSchema } from "./question";

// Not `z.uuid()`: Postgres also accepts ids like the ones in our sample data.
const id = z.guid();

const text = z.string().trim().min(1);
const optionalText = z.string().nullable().default(null);

// A signed link from the cloud, or a path beside a package loaded from a file.
const fileLink = z.string().min(1).nullable().default(null);

const exerciseSchema = z
    .object({
        id,
        title: text,
        date: z.iso.date(),
        lessonNo: z.int().nullable().default(null),
        lessonTopic: optionalText,
        biblePassage: optionalText,
        memoryVerse: optionalText,
        // The session's group count must stay within these.
        groupMin: z.int().min(1),
        groupMax: z.int().min(1),
    })
    .refine((exercise) => exercise.groupMax >= exercise.groupMin, {
        path: ["groupMax"],
        message: "groupMax is below groupMin",
    });

// A question's rules, plus what only a stored question has.
const packageQuestionSchema = z.intersection(questionSchema, z.object({ id, imageUrl: fileLink }));
export type PackageQuestion = z.infer<typeof packageQuestionSchema>;

// Every part may be missing: branding must never stop a game.
const brandingSchema = z.object({
    churchName: optionalText,
    logoUrl: fileLink,
    logoWideUrl: fileLink,
});

/**
 * What the laptop downloads before a game (spec §5.3). Unknown fields are dropped.
 * It holds the correct answers, so it must never be sent to a screen as it is.
 */
export const exercisePackageSchema = z.object({
    packageVersion: z.int().min(0),
    exercise: exerciseSchema,
    // In playing order.
    questions: z
        .array(packageQuestionSchema)
        .min(1)
        .refine(
            (questions) => new Set(questions.map((q) => q.id)).size === questions.length,
            "Two questions have the same id",
        ),
    branding: brandingSchema,
});
export type ExercisePackage = z.infer<typeof exercisePackageSchema>;
