// Transcripts (spec §6.5), worked out as plain data and then written as CSV or PDF, so the
// files can't disagree. For admins only: they hold names and phone numbers.
import {
    answerOptions,
    finishedRuns,
    formatScore,
    individualResults,
    QUESTION_TYPE_RULES,
    type ResultsRecord,
} from "@lo-quiz/shared";
import { type Cell, toCsv } from "./csv";
import { showDate } from "./exercises";

export type ExerciseDetails = {
    title: string;
    exercise_date: string;
    lesson_no: number | null;
    lesson_topic: string | null;
    bible_passage: string | null;
    memory_verse: string | null;
};

export type Transcript = ReturnType<typeof generalTranscript>;

/** Times are shown as the church's clock had them, wherever the server is. */
export const showTime = (time: number) =>
    new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Lagos",
    }).format(time);

function heading(record: ResultsRecord, exercise: ExerciseDetails, churchName: string | null) {
    return {
        churchName,
        title: exercise.title,
        details: [
            ["Date", showDate(exercise.exercise_date)],
            ["Lesson", exercise.lesson_no === null ? null : String(exercise.lesson_no)],
            ["Topic", exercise.lesson_topic],
            ["Bible passage", exercise.bible_passage],
            ["Memory verse", exercise.memory_verse],
            ["Played", showTime(record.startedAt)],
        ].filter((detail): detail is [string, string] => Boolean(detail[1])),
    };
}

/** Everyone's results, in the order both transcripts use, and what they were worked out from. */
function marked(record: ResultsRecord) {
    // By name first, so those who share a place are listed alphabetically.
    const participants = [...record.participants].sort((a, b) =>
        a.fullName.localeCompare(b.fullName, "en"),
    );
    const runs = finishedRuns(record);
    const groupName = (index: number | null) =>
        index === null ? "" : (record.groups[index]?.name ?? "");
    return { ...individualResults(participants, runs), runs, groupName };
}

export function generalTranscript(
    record: ResultsRecord,
    exercise: ExerciseDetails,
    churchName: string | null,
) {
    const { results, best, classAverage, groupName } = marked(record);

    return {
        ...heading(record, exercise, churchName),
        best: best.map((result) => result.participant.fullName),
        classAverage,
        participants: results.map((result) => ({
            position: result.position,
            name: result.participant.fullName,
            phone: result.participant.phone,
            group: groupName(result.participant.group),
            correct: result.correct,
            eligible: result.eligible,
            percentage: result.percentage,
        })),
        groups: record.groupResults.map((result) => ({
            position: result.position,
            name: groupName(result.groupIndex),
            total: formatScore(result.total),
        })),
    };
}

export type StudentTranscript = NonNullable<ReturnType<typeof individualTranscript>>;

/** One student's, or null if they weren't in this game or were removed from it. */
export function individualTranscript(
    record: ResultsRecord,
    exercise: ExerciseDetails,
    churchName: string | null,
    participantId: string,
) {
    const { results, runs, groupName } = marked(record);
    const result = results.find((r) => r.participant.id === participantId);
    if (!result) return null;

    // Only the questions that count for them, so the list adds up to the score.
    const questions = record.questions.flatMap(({ question, skipped, eligible }, index) => {
        if (skipped || !QUESTION_TYPE_RULES[question.type].scored) return [];
        if (!(participantId in eligible)) return [];

        const named = (option: number) =>
            `${answerOptions[option]?.label}. ${question.options[option]}`;
        const chosen = runs[index]?.answers[participantId]?.option;
        return [
            {
                number: index + 1,
                prompt: question.prompt,
                answer: chosen === undefined ? "No answer" : named(chosen),
                correctAnswer: question.correctIndex === null ? "" : named(question.correctIndex),
                right: chosen === question.correctIndex,
            },
        ];
    });

    return {
        ...heading(record, exercise, churchName),
        name: result.participant.fullName,
        phone: result.participant.phone,
        group: groupName(result.participant.group),
        correct: result.correct,
        eligible: result.eligible,
        percentage: result.percentage,
        position: result.position,
        questions,
    };
}

/** "66.67%", or a dash where there is no percentage. */
export const showPercentage = (value: number | null) =>
    value === null ? "—" : `${formatScore(value)}%`;

export function transcriptCsv(transcript: Transcript): string {
    const rows: Cell[][] = [
        ...(transcript.churchName ? [[transcript.churchName]] : []),
        [transcript.title],
        ...transcript.details,
        [],
        ["Best student(s)", ...transcript.best],
        ["Class average (%)", transcript.classAverage],
        [],
        ["Position", "Name", "Phone", "Group", "Correct", "Eligible", "Percentage"],
        ...transcript.participants.map((p) => [
            p.position,
            p.name,
            p.phone,
            p.group,
            p.correct,
            p.eligible,
            p.percentage,
        ]),
        [],
        ["Position", "Group", "Total"],
        // Text, so that 2.50 keeps both its decimals.
        ...transcript.groups.map((g) => [g.position, g.name, g.total]),
    ];
    return toCsv(rows);
}

export const slug = (text: string) =>
    text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60);

/** Safe in a download header and on any computer. `student` is for their own transcript. */
export function fileName(
    exercise: ExerciseDetails,
    extension: "csv" | "pdf",
    student?: string,
): string {
    const parts = [
        "lo-quiz-transcript",
        slug(exercise.title) || "exercise",
        exercise.exercise_date,
        student && slug(student),
    ];
    return `${parts.filter(Boolean).join("-")}.${extension}`;
}
