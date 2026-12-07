// The record of a finished game (spec §5.4), worked out from the engine's state.
import { type ResultsRecord, resultsRecordSchema } from "@lo-quiz/shared";
import { standings } from "./engine/standings";
import type { GameState } from "./engine/types";

/** null if there is nothing to record: no finished game, or no question was opened. */
export function resultsRecord(
    state: GameState,
    from: { consoleVersion: string; deviceId: string | null },
): ResultsRecord | null {
    if (state.phase !== "ended" && state.phase !== "submitted") return null;
    const { exercise, runs, settings } = state;
    const [first] = runs;
    if (!first) return null;

    // Parsing drops what must not travel, such as where pictures are on this laptop.
    return resultsRecordSchema.parse({
        sessionId: state.sessionId,
        exerciseId: exercise.exercise.id,
        ...from,
        startedAt: first.openedAt,
        endedAt: state.endedAt,
        settings,
        questions: runs.map((run) => ({
            index: run.questionIndex,
            question: exercise.questions[run.questionIndex],
            skipped: run.skipped,
            eligible: run.eligible,
        })),
        groups: settings.groupNames.map((name, id) => ({ id, name })),
        participants: state.participants.map((p) => ({
            id: p.id,
            fullName: p.fullName,
            phone: p.phone,
            group: p.groupIndex,
            removed: p.removed,
        })),
        answers: runs.flatMap((run) =>
            Object.entries(run.answers).map(([participantId, answer]) => ({
                participantId,
                questionIndex: run.questionIndex,
                option: answer.option,
                receivedAt: answer.receivedAt,
            })),
        ),
        groupResults: standings(state),
    });
}
