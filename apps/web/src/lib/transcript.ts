// The general transcript (spec §6.5), worked out once and then written as CSV or PDF, so the
// two can't disagree. For admins only: it holds names and phone numbers.
import { finishedRuns, formatScore, individualResults, type ResultsRecord } from "@lo-quiz/shared";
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

export function generalTranscript(
    record: ResultsRecord,
    exercise: ExerciseDetails,
    churchName: string | null,
) {
    // By name first, so those who share a place are listed alphabetically.
    const participants = [...record.participants].sort((a, b) =>
        a.fullName.localeCompare(b.fullName, "en"),
    );
    const { results, best, classAverage } = individualResults(participants, finishedRuns(record));
    const groupName = (index: number | null) =>
        index === null ? "" : (record.groups[index]?.name ?? "");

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

/** Safe in a download header and on any computer. */
export function fileName(exercise: ExerciseDetails, extension: "csv" | "pdf"): string {
    const slug = exercise.title
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60);
    return `lo-quiz-transcript-${slug || "exercise"}-${exercise.exercise_date}.${extension}`;
}
