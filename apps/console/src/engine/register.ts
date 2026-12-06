import { autoAssignGroup, normaliseName, normalisePhone } from "@lo-quiz/shared";
import { z } from "zod";
import { reject } from "./reject";
import type { Action, GameState, Participant, Session, Step } from "./types";

type Register = Extract<Action, { type: "register" }>;

/** Members of each group now. Removed participants are not members. */
function memberCounts({ settings, participants }: Session): number[] {
    return settings.groupNames.map(
        (_, index) => participants.filter((p) => !p.removed && p.groupIndex === index).length,
    );
}

/** Joining, or coming back with the same phone number (spec §2.1, §3). */
export function register(state: GameState, action: Register): Step {
    if (state.phase === "idle" || state.phase === "loaded") return reject(state, "lobby_closed");

    const fullName = normaliseName(action.fullName);
    if (fullName === null) return reject(state, "invalid_name");
    const phone = normalisePhone(action.phone);
    if (phone === null) return reject(state, "invalid_phone");

    // Coming back is not joining, so it is allowed whenever the number is known.
    const known = state.participants.find((p) => p.phone === phone);
    if (known) {
        if (known.removed) return reject(state, "not_eligible");
        return { state, events: [{ type: "participant_resumed", participantId: known.id }] };
    }

    if (state.phase === "ended" || state.phase === "submitted") {
        return reject(state, "session_ended");
    }
    // Pausing in the lobby doesn't start the game, so joining then isn't late.
    const started =
        state.phase !== "lobby" && !(state.phase === "paused" && state.resumeTo === "lobby");
    if (started && !state.settings.lateJoining) {
        return reject(state, "lobby_closed");
    }

    const id = z.guid().safeParse(action.participantId);
    if (!id.success || !action.sessionToken) return reject(state, "invalid_payload");
    if (state.participants.some((p) => p.id === id.data)) return reject(state, "invalid_payload");

    const participant: Participant = {
        id: id.data,
        fullName,
        phone,
        sessionToken: action.sessionToken,
        groupIndex:
            state.settings.assignmentMode === "auto" ? autoAssignGroup(memberCounts(state)) : null,
        removed: false,
    };
    return {
        state: { ...state, participants: [...state.participants, participant] },
        events: [{ type: "participant_registered", participantId: participant.id }],
    };
}
