import { reject } from "./reject";
import type { Action, GameState, Participant, Session, SessionPhase, Step } from "./types";

type GroupAction = Extract<
    Action,
    { type: "choose_group" | "move_participant" | "remove_participant" }
>;

// Not `question_ready` or `question_open`: nobody is regrouped around a question (spec §2.4).
export const BETWEEN_QUESTIONS: SessionPhase[] = ["lobby", "question_closed", "paused"];

const EVENTS = {
    choose_group: "group_chosen",
    move_participant: "participant_moved",
    remove_participant: "participant_removed",
} as const;

/** Members of each group now. Removed participants are not members. */
export function memberCounts({ settings, participants }: Session): number[] {
    return settings.groupNames.map(
        (_, index) => participants.filter((p) => !p.removed && p.groupIndex === index).length,
    );
}

/**
 * A participant picking a first group, or the host moving or removing one (spec §2.4).
 * The caller makes sure who is asking: a phone for itself, or the host.
 */
export function changeGroup(state: GameState, action: GroupAction): Step {
    if (state.phase === "idle" || state.phase === "loaded") return reject(state, "wrong_state");
    if (state.phase === "ended" || state.phase === "submitted") {
        return reject(state, "session_ended");
    }
    if (!BETWEEN_QUESTIONS.includes(state.phase)) return reject(state, "wrong_state");

    const participant = state.participants.find((p) => p.id === action.participantId);
    if (!participant) return reject(state, "invalid_payload");
    if (participant.removed) return reject(state, "not_eligible");

    let changed: Participant;
    if (action.type === "remove_participant") {
        changed = { ...participant, removed: true };
    } else {
        // A phone picks only once. After that, only the host moves people.
        if (action.type === "choose_group" && participant.groupIndex !== null) {
            return reject(state, "duplicate");
        }
        if (state.settings.groupNames[action.groupIndex] === undefined) {
            return reject(state, "invalid_payload");
        }
        changed = { ...participant, groupIndex: action.groupIndex };
    }

    return {
        state: {
            ...state,
            participants: state.participants.map((p) => (p === participant ? changed : p)),
        },
        events: [{ type: EVENTS[action.type], participantId: participant.id }],
    };
}
