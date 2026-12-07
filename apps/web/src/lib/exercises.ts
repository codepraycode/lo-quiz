// What the exercise pages need between the form, the shared rules and the `exercise` table.
import { DEFAULT_GROUP_LIMITS, type ExerciseDetails, exerciseDetailsSchema } from "@lo-quiz/shared";
import type { Database } from "./database.types";

type ExerciseRow = Database["public"]["Tables"]["exercise"]["Row"];

const FIELDS = [
    "title",
    "date",
    "lessonNo",
    "lessonTopic",
    "biblePassage",
    "memoryVerse",
    "groupMin",
    "groupMax",
] as const;
export type ExerciseField = (typeof FIELDS)[number];

/** The form's contents, as text. */
export type ExerciseValues = Record<ExerciseField, string>;
export type ExerciseErrors = Partial<Record<ExerciseField, string>>;

export const NEW_EXERCISE: ExerciseValues = {
    title: "",
    date: "",
    lessonNo: "",
    lessonTopic: "",
    biblePassage: "",
    memoryVerse: "",
    groupMin: String(DEFAULT_GROUP_LIMITS.min),
    groupMax: String(DEFAULT_GROUP_LIMITS.max),
};

/** `values` is what was typed, so a refused form can be shown again unchanged. */
export function readExerciseForm(
    form: FormData,
):
    | { values: ExerciseValues; details: ExerciseDetails; errors: null }
    | { values: ExerciseValues; details: null; errors: ExerciseErrors } {
    const values = { ...NEW_EXERCISE };
    for (const field of FIELDS) values[field] = String(form.get(field) ?? "");

    const parsed = exerciseDetailsSchema.safeParse(values);
    if (parsed.success) return { values, details: parsed.data, errors: null };

    const errors: ExerciseErrors = {};
    for (const issue of parsed.error.issues) {
        errors[issue.path[0] as ExerciseField] ??= issue.message;
    }
    return { values, details: null, errors };
}

/** The columns an admin edits here. Status, link and package version are left alone. */
export function toRow(details: ExerciseDetails) {
    return {
        title: details.title,
        exercise_date: details.date,
        lesson_no: details.lessonNo,
        lesson_topic: details.lessonTopic,
        bible_passage: details.biblePassage,
        memory_verse: details.memoryVerse,
        group_min: details.groupMin,
        group_max: details.groupMax,
    };
}

export function toValues(row: ReturnType<typeof toRow>): ExerciseValues {
    return {
        title: row.title,
        date: row.exercise_date,
        lessonNo: row.lesson_no?.toString() ?? "",
        lessonTopic: row.lesson_topic ?? "",
        biblePassage: row.bible_passage ?? "",
        memoryVerse: row.memory_verse ?? "",
        groupMin: String(row.group_min),
        groupMax: String(row.group_max),
    };
}

const STATUS_NAMES: Record<string, string> = {
    draft: "Draft",
    collecting: "Collecting questions",
    ready: "Ready",
    played: "Played",
    archived: "Archived",
};
export const statusName = (status: ExerciseRow["status"]) => STATUS_NAMES[status] ?? status;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** "13 Dec 2026". A plain date has no time zone, so it is read and shown as UTC. */
export const showDate = (date: string) => dateFormat.format(new Date(`${date}T00:00:00Z`));
