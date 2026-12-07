// The cloud's re-check of a results record (spec §5.4): the numbers must follow from the
// answers, by the same rules the laptop scored with.

import type { ResultsRecord } from "./console-api";
import { type FinishedRun, groupResults } from "./group-results";

// Sums of fractions can differ in the last digit.
const same = (a: number | null, b: number | null) =>
    a === null || b === null ? a === b : Math.abs(a - b) < 1e-9;

const hasRepeats = (values: readonly unknown[]) => new Set(values).size < values.length;

/** The record's questions in the form the scoring rules take. */
export function finishedRuns({ questions, answers }: ResultsRecord): FinishedRun[] {
    const given = questions.map((): Record<string, { option: number }> => ({}));
    for (const { participantId, questionIndex, option } of answers) {
        const into = given[questionIndex];
        if (into) into[participantId] = { option };
    }
    return questions.map((played, i) => ({
        type: played.question.type,
        correctIndex: played.question.correctIndex,
        skipped: played.skipped,
        eligible: played.eligible,
        answers: given[i] ?? {},
    }));
}

/** What is wrong with the record, or null. Never mentions a name or number. */
export function resultsProblem(record: ResultsRecord): string | null {
    const { settings, questions, groups, participants, answers } = record;
    const count = settings.groupCount;

    if (record.endedAt < record.startedAt) return "It ends before it starts";
    if (
        groups.length !== count ||
        groups.some((group, i) => group.id !== i || group.name !== settings.groupNames[i])
    ) {
        return "The groups don't match the settings";
    }
    if (hasRepeats(participants.map((p) => p.id))) return "A participant is listed twice";
    if (hasRepeats(participants.map((p) => p.phone))) return "A phone number is listed twice";
    if (participants.some((p) => p.group !== null && p.group >= count)) {
        return "A participant is in a group that doesn't exist";
    }
    if (questions.some((q, i) => q.index !== i)) return "The questions are out of order";
    if (hasRepeats(questions.map((q) => q.question.id))) return "A question is listed twice";

    const known = new Set(participants.map((p) => p.id));
    for (const { eligible } of questions) {
        for (const [id, group] of Object.entries(eligible)) {
            if (!known.has(id) || group >= count) return "A question's eligible list is wrong";
        }
    }

    const answered = new Set<string>();
    for (const { participantId, questionIndex, option } of answers) {
        const played = questions[questionIndex];
        if (!played) return "An answer is for a question that wasn't played";
        if (!(participantId in played.eligible)) return "An answer is from someone not eligible";
        if (option >= played.question.options.length) return "An answer picks a missing option";
        const once = `${questionIndex}:${participantId}`;
        if (answered.has(once)) return "Someone answered a question twice";
        answered.add(once);
    }

    const expected = groupResults(count, finishedRuns(record));
    const matches =
        record.groupResults.length === expected.length &&
        expected.every((right) => {
            const sent = record.groupResults.find((r) => r.groupIndex === right.groupIndex);
            return (
                sent !== undefined &&
                sent.position === right.position &&
                same(sent.total, right.total) &&
                sent.perQuestion.length === right.perQuestion.length &&
                right.perQuestion.every((score, i) => same(score, sent.perQuestion[i] ?? null))
            );
        });
    return matches ? null : "The scores don't follow from the answers";
}
