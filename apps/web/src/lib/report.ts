// Reports on one game (spec §6.5), worked out as plain data and then shown on a page or
// written as CSV, so the two can't disagree. They count students and questions and never
// name a student. Like the transcripts, they leave out removed participants.
import {
    finishedRuns,
    formatScore,
    percentage,
    QUESTION_CATEGORIES,
    QUESTION_TYPE_RULES,
    type ResultsRecord,
} from "@lo-quiz/shared";
import { type Cell, toCsv } from "./csv";
import { CATEGORY_NAMES } from "./questions";
import { type ExerciseDetails, showTime, slug } from "./transcript";

export const REPORTS = ["participation", "groups", "most-missed", "categories"] as const;
export type ReportName = (typeof REPORTS)[number];

export const REPORT_TITLES: Record<ReportName, string> = {
    participation: "Participation",
    groups: "Group results",
    "most-missed": "Most-missed questions",
    categories: "Performance by category",
};

export type GameReport = ReturnType<typeof gameReport>;

export function gameReport(
    record: ResultsRecord,
    exercise: Pick<ExerciseDetails, "title" | "exercise_date">,
    churchName: string | null,
) {
    const removed = new Set(record.participants.filter((p) => p.removed).map((p) => p.id));
    const students = record.participants.filter((p) => !p.removed);
    const runs = finishedRuns(record);
    const groupName = (index: number) => record.groups[index]?.name ?? "";

    // What happened to each question that was asked. Skipped questions never reached anyone.
    const questions = record.questions.flatMap((played, index) => {
        const run = runs[index];
        if (!run || played.skipped) return [];
        const eligible = Object.keys(run.eligible).filter((id) => !removed.has(id));
        const answered = eligible.filter((id) => id in run.answers);
        const scored = QUESTION_TYPE_RULES[played.question.type].scored;
        const correct = scored
            ? answered.filter((id) => run.answers[id]?.option === run.correctIndex).length
            : 0;
        return [
            {
                number: index + 1,
                prompt: played.question.prompt,
                category: played.question.category,
                scored,
                eligible: eligible.length,
                answered: answered.length,
                correct,
                /** The students it counted for who answered it, before it was marked. */
                answeredIds: answered,
            },
        ];
    });
    const scoredQuestions = questions.filter((q) => q.scored);

    // Someone took part if they answered at least one question that was scored.
    const tookPart = new Set(scoredQuestions.flatMap((q) => q.answeredIds));
    const inGroup = (index: number | null) => students.filter((p) => p.group === index);
    const partRow = (name: string, members: typeof students) => ({
        name,
        registered: members.length,
        answered: members.filter((p) => tookPart.has(p.id)).length,
    });
    const withShare = <T extends { registered: number; answered: number }>(row: T) => ({
        ...row,
        percentage: percentage(row.answered, row.registered),
    });
    const ungrouped = inGroup(null);

    const scoredRuns = record.questions.flatMap((played, index) =>
        !played.skipped && QUESTION_TYPE_RULES[played.question.type].scored ? [index] : [],
    );

    return {
        churchName,
        title: exercise.title,
        date: exercise.exercise_date,
        played: showTime(record.startedAt),

        participation: {
            total: withShare(partRow("Everyone", students)),
            groups: [
                ...record.groups.map((group) => partRow(group.name, inGroup(group.id))),
                ...(ungrouped.length > 0 ? [partRow("No group", ungrouped)] : []),
            ].map(withShare),
            questions: questions.map((q) => ({
                number: q.number,
                prompt: q.prompt,
                eligible: q.eligible,
                answered: q.answered,
                percentage: percentage(q.answered, q.eligible),
            })),
        },

        groups: {
            // One column for each question that was scored.
            columns: scoredRuns.map((index) => index + 1),
            rows: record.groupResults.map((result) => ({
                position: result.position,
                name: groupName(result.groupIndex),
                members: inGroup(result.groupIndex).length,
                scores: scoredRuns.map((index) => formatScore(result.perQuestion[index] ?? null)),
                total: formatScore(result.total),
            })),
        },

        mostMissed: scoredQuestions
            .filter((q) => q.eligible - q.correct > 0)
            .map((q) => ({
                number: q.number,
                prompt: q.prompt,
                category: CATEGORY_NAMES[q.category],
                eligible: q.eligible,
                missed: q.eligible - q.correct,
                percentage: percentage(q.eligible - q.correct, q.eligible),
            }))
            // Worst first. Equal ones keep the order they were asked in.
            .sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0) || a.number - b.number),

        categories: QUESTION_CATEGORIES.flatMap((category) => {
            const of = scoredQuestions.filter((q) => q.category === category);
            if (of.length === 0) return [];
            const eligible = of.reduce((sum, q) => sum + q.eligible, 0);
            const correct = of.reduce((sum, q) => sum + q.correct, 0);
            return [
                {
                    name: CATEGORY_NAMES[category],
                    questions: of.length,
                    correct,
                    eligible,
                    percentage: percentage(correct, eligible),
                },
            ];
        }),
    };
}

/** One report as a spreadsheet: its heading, then its table. */
export function reportCsv(report: GameReport, name: ReportName): string {
    const heading: Cell[][] = [
        ...(report.churchName ? [[report.churchName]] : []),
        [report.title],
        [REPORT_TITLES[name]],
        ["Played", report.played],
        [],
    ];
    return toCsv([...heading, ...table(report, name)]);
}

function table(report: GameReport, name: ReportName): Cell[][] {
    if (name === "participation") {
        const { total, groups, questions } = report.participation;
        const row = (r: typeof total): Cell[] => [r.name, r.registered, r.answered, r.percentage];
        return [
            ["Group", "Registered", "Answered at least one scored question", "Percentage"],
            row(total),
            ...groups.map(row),
            [],
            ["Question", "Prompt", "Eligible", "Answered", "Percentage"],
            ...questions.map((q) => [q.number, q.prompt, q.eligible, q.answered, q.percentage]),
        ];
    }
    if (name === "groups") {
        const { columns, rows } = report.groups;
        return [
            ["Position", "Group", "Members", ...columns.map((n) => `Q${n}`), "Total"],
            // Text, so that 0.50 keeps both its decimals.
            ...rows.map((r) => [r.position, r.name, r.members, ...r.scores, r.total]),
        ];
    }
    if (name === "most-missed") {
        return [
            ["Question", "Prompt", "Category", "Eligible", "Missed", "Percentage missed"],
            ...report.mostMissed.map((q) => [
                q.number,
                q.prompt,
                q.category,
                q.eligible,
                q.missed,
                q.percentage,
            ]),
        ];
    }
    return [
        ["Category", "Questions", "Correct", "Eligible", "Percentage correct"],
        ...report.categories.map((c) => [c.name, c.questions, c.correct, c.eligible, c.percentage]),
    ];
}

/** Safe in a download header and on any computer. */
export function reportFileName(
    exercise: Pick<ExerciseDetails, "title" | "exercise_date">,
    name: ReportName,
): string {
    const parts = [
        "lo-quiz-report",
        name,
        slug(exercise.title) || "exercise",
        exercise.exercise_date,
    ];
    return `${parts.join("-")}.csv`;
}
