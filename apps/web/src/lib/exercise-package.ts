// Builds what a laptop downloads (spec §5.3) from the stored rows. Server code only: it holds
// the correct answers.
import { type ExercisePackage, exercisePackageSchema } from "@lo-quiz/shared";

export type ExerciseRow = {
    id: string;
    title: string;
    exercise_date: string;
    lesson_no: number | null;
    lesson_topic: string | null;
    bible_passage: string | null;
    memory_verse: string | null;
    group_min: number;
    group_max: number;
    package_version: number;
    /** The approved ones, in any order. */
    question: {
        id: string;
        type: string;
        category: string;
        prompt: string;
        options: unknown;
        correct_index: number | null;
        time_limit_s: number | null;
        bible_ref: string | null;
        image_path: string | null;
        position: number | null;
        created_at: string;
    }[];
};

export type BrandingRow = {
    church_name: string;
    logo_path: string | null;
    logo_wide_path: string | null;
} | null;

/** A short-lived link to a stored file, or null if it can't be made. */
export type Sign = (bucket: "question-images" | "branding", path: string) => Promise<string | null>;

type Question = ExerciseRow["question"][number];

/** The order the dashboard shows them in: by position, then oldest first. */
const playingOrder = (a: Question, b: Question) =>
    (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER) ||
    a.created_at.localeCompare(b.created_at);

export async function buildPackage(
    exercise: ExerciseRow,
    branding: BrandingRow,
    sign: Sign,
): Promise<ExercisePackage> {
    const questions = await Promise.all(
        [...exercise.question].sort(playingOrder).map(async (question) => {
            let imageUrl: string | null = null;
            if (question.image_path) {
                imageUrl = await sign("question-images", question.image_path);
                // The question may make no sense without its picture.
                if (!imageUrl) throw new Error(`No link for ${question.image_path}`);
            }
            return {
                id: question.id,
                type: question.type,
                category: question.category,
                prompt: question.prompt,
                options: question.options,
                correctIndex: question.correct_index,
                timeLimitS: question.time_limit_s,
                bibleRef: question.bible_ref,
                imageUrl,
            };
        }),
    );
    const logo = async (path: string | null | undefined) => (path ? sign("branding", path) : null);

    // Checked here too, so a laptop is never sent something it can't play.
    return exercisePackageSchema.parse({
        packageVersion: exercise.package_version,
        exercise: {
            id: exercise.id,
            title: exercise.title,
            date: exercise.exercise_date,
            lessonNo: exercise.lesson_no,
            lessonTopic: exercise.lesson_topic,
            biblePassage: exercise.bible_passage,
            memoryVerse: exercise.memory_verse,
            groupMin: exercise.group_min,
            groupMax: exercise.group_max,
        },
        questions,
        branding: {
            churchName: branding?.church_name ?? null,
            logoUrl: await logo(branding?.logo_path),
            logoWideUrl: await logo(branding?.logo_wide_path),
        },
    });
}
