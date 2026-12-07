// Taking in a finished game (spec §5.4), from a laptop or from an uploaded file. Server code
// only. Nothing here logs a name or a number.
import {
    QUESTION_TYPE_RULES,
    type ResultsRecord,
    resultsProblem,
    resultsRecordSchema,
} from "@lo-quiz/shared";
import { type Answer, refuse } from "./api";

export type Stored = "received" | "unknown_exercise" | "unknown_question" | "wrong_exercise";

/** The record as the database's rows. */
export function toRows(record: ResultsRecord, deviceId: string) {
    const iso = (time: number) => new Date(time).toISOString();
    const groupName = (index: number | null) =>
        index === null ? null : (record.settings.groupNames[index] ?? null);
    return {
        p_session: {
            id: record.sessionId,
            exercise_id: record.exerciseId,
            device_id: deviceId,
            settings: record.settings,
            started_at: iso(record.startedAt),
            ended_at: iso(record.endedAt),
        },
        p_participants: record.participants.map((p) => ({
            id: p.id,
            full_name: p.fullName,
            phone: p.phone,
            group_name: groupName(p.group),
            removed: p.removed,
        })),
        p_questions: record.questions.map((played) => ({
            question_index: played.index,
            question_id: played.question.id,
            eligible: played.eligible,
            skipped: played.skipped,
        })),
        p_answers: record.answers.map((answer) => {
            const played = record.questions[answer.questionIndex];
            // null where there is nothing to be right about.
            const scored =
                played && !played.skipped && QUESTION_TYPE_RULES[played.question.type].scored;
            return {
                participant_id: answer.participantId,
                question_index: answer.questionIndex,
                option: answer.option,
                is_correct: scored ? answer.option === played.question.correctIndex : null,
                received_at: iso(answer.receivedAt),
            };
        }),
        p_groups: record.groupResults.map((result) => ({
            group_name: groupName(result.groupIndex),
            per_question: result.perQuestion,
            total: result.total,
            position: result.position,
        })),
        p_payload: record,
    };
}

export type Store = (rows: ReturnType<typeof toRows>) => Promise<Stored>;

/** The record, if it reads and its numbers add up; otherwise why not. */
export function checkRecord(
    input: unknown,
): { ok: true; record: ResultsRecord } | { ok: false; answer: Answer } {
    const parsed = resultsRecordSchema.safeParse(input);
    if (!parsed.success) {
        const message = "This isn't a results record the cloud can read.";
        return { ok: false, answer: refuse(400, "invalid_payload", message) };
    }
    const problem = resultsProblem(parsed.data);
    if (problem) {
        const message = `The results don't add up: ${problem}.`;
        return { ok: false, answer: refuse(422, "inconsistent_results", message) };
    }
    return { ok: true, record: parsed.data };
}

export async function storeResults(
    record: ResultsRecord,
    deviceId: string,
    store: Store,
): Promise<Answer<{ received: true }>> {
    const stored = await store(toRows(record, deviceId));
    if (stored === "received") return { status: 200, body: { ok: true, data: { received: true } } };
    if (stored === "wrong_exercise") {
        const message = "This session belongs to another exercise.";
        return refuse(422, "inconsistent_results", message);
    }
    return refuse(404, "not_available", "The cloud doesn't have this exercise or its questions.");
}
