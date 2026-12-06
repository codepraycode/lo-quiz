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
    /** As set when it opened, so a later change never alters what is on screen. */
    revealMode: SessionSettings["revealMode"];
};

export type Session = {
    sessionId: string;
    exercise: ExercisePackage;
    settings: SessionSettings;
    participants: Participant[];
    runs: QuestionRun[];
};

// Phases that have no fields of their own (so far).
type PlainPhase = "lobby" | "question_open" | "ended" | "submitted";

/** The phases of spec §3. Only a phase with a session has participants. */
export type GameState =
    | { phase: "idle" }
    | { phase: "loaded"; exercise: ExercisePackage }
    | (Session & { phase: PlainPhase })
    // The question about to open is number `runs.length`.
    | (Session & { phase: "question_ready"; opensAt: number })
    | (Session & { phase: "question_closed"; closedAt: number })
    | (Session & { phase: "paused"; resumeTo: "lobby" | "question_ready" | "question_closed" });

export type SessionPhase = Exclude<GameState["phase"], "idle" | "loaded">;

/**
 * Something that is asked of the engine. Whatever must be random (ids, tokens) is made by
 * the caller and sent in here, so replaying the same actions rebuilds the same game.
 */
export type Action =
    // Checked by the engine, so both are unknown until then.
    | { type: "load_exercise"; package: unknown }
    | { type: "open_lobby"; sessionId: string; settings: unknown }
    // `participantId` and `sessionToken` are used only if the phone number is new.
    | {
          type: "register";
          participantId: string;
          sessionToken: string;
          fullName: string;
          phone: string;
      }
    // Every setting: anything left out goes back to its default.
    | { type: "configure"; settings: unknown }
    | { type: "choose_group"; participantId: string; groupIndex: number }
    | { type: "move_participant"; participantId: string; groupIndex: number }
    | { type: "remove_participant"; participantId: string }
    | { type: "answer"; participantId: string; questionIndex: number; option: number }
    | { type: "start" }
    | { type: "pause" }
    | { type: "resume" }
    | { type: "skip" }
    // The dashboard asks "are you sure?" before sending this.
    | { type: "end" }
    // The cloud has confirmed that it has the results.
    | { type: "results_received" }
    // Sent once after replaying a saved game.
    | { type: "recover" }
    | { type: "next" }
    // Sent when the time given by `nextTickAt` arrives.
    | { type: "tick" };

// The error codes of spec §4.2 that the engine uses.
export type RejectionCode =
    | "wrong_state"
    | "invalid_payload"
    | "invalid_name"
    | "invalid_phone"
    | "lobby_closed"
    | "session_ended"
    | "not_eligible"
    | "duplicate"
    | "late";

/** Something that happened. What each screen may see of it is decided elsewhere. */
export type GameEvent =
    | { type: "exercise_loaded" }
    | { type: "lobby_opened" }
    | { type: "participant_registered"; participantId: string }
    | { type: "participant_resumed"; participantId: string }
    | { type: "group_chosen"; participantId: string }
    | { type: "participant_moved"; participantId: string }
    | { type: "participant_removed"; participantId: string }
    | { type: "question_ready"; questionIndex: number }
    | { type: "question_opened"; questionIndex: number }
    | { type: "answer_accepted"; participantId: string; questionIndex: number }
    | { type: "question_closed"; questionIndex: number }
    | { type: "game_ended" }
    | { type: "paused" }
    | { type: "resumed" }
    | { type: "recovered" }
    | { type: "settings_changed" }
    | { type: "results_submitted" }
    | { type: "rejected"; code: RejectionCode };

export type Step = { state: GameState; events: GameEvent[] };
