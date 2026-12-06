import type { ExercisePackage, SessionSettings } from "@lo-quiz/shared";

// Names follow docs/domain-model.md. Everything here is plain JSON data.
// A group is its index in `settings.groupNames`.

export type Participant = {
    id: string;
    fullName: string;
    /** E.164, for example +2348031234567. */
    phone: string;
    sessionToken: string;
    /** null until a group is chosen (self-select). */
    groupIndex: number | null;
    removed: boolean;
};

export type QuestionRun = {
    questionIndex: number;
    openedAt: number;
    endsAt: number;
    /** Participant id → group index, as they were when the question opened. */
    eligible: Record<string, number>;
    answers: Record<string, { option: number; receivedAt: number }>;
    skipped: boolean;
};

export type Session = {
    sessionId: string;
    exercise: ExercisePackage;
    settings: SessionSettings;
    participants: Participant[];
    runs: QuestionRun[];
};

/** One shape per phase (spec §3), so code can't read what a phase doesn't have. */
export type GameState =
    | { phase: "idle" }
    | { phase: "loaded"; exercise: ExercisePackage }
    | (Session & { phase: "lobby" });

/**
 * Something that is asked of the engine. Whatever must be random (ids, tokens) is made by
 * the caller and sent in here, so replaying the same actions rebuilds the same game.
 */
export type Action =
    // Checked by the engine, so both are unknown until then.
    | { type: "load_exercise"; package: unknown }
    | { type: "open_lobby"; sessionId: string; settings: unknown };

export type RejectionCode = "wrong_state" | "invalid_payload";

/** Something that happened. What each screen may see of it is decided elsewhere. */
export type GameEvent =
    | { type: "exercise_loaded" }
    | { type: "lobby_opened" }
    | { type: "rejected"; code: RejectionCode };

export type Step = { state: GameState; events: GameEvent[] };
