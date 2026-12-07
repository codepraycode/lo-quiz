// The lifecycles an admin drives (docs/domain-model.md §6.1 and §6.2).
export type QuestionStatus = "pending" | "approved" | "rejected";
export type ExerciseStatus = "draft" | "collecting" | "ready" | "played" | "archived";

const QUESTION_MOVES: Record<QuestionStatus, readonly QuestionStatus[]> = {
    pending: ["approved", "rejected"],
    approved: ["pending"],
    rejected: ["pending"],
};

export const canMoveQuestion = (from: QuestionStatus, to: QuestionStatus) =>
    QUESTION_MOVES[from].includes(to);

/** The statuses an exercise may be in to become the one asked for. */
export const EXERCISE_FROM = {
    ready: ["draft", "collecting"],
    // Opened for teachers' questions, or reopened for changes.
    collecting: ["draft", "ready"],
} as const satisfies Record<string, readonly ExerciseStatus[]>;

/** What Postgres reports when a rule in the database refuses a change. */
export const REFUSED_BY_RULE = "23514";
