import { autoAssignGroup, sessionSettingsSchema } from "@lo-quiz/shared";
import { BETWEEN_QUESTIONS, memberCounts } from "./groups";
import { hasStarted } from "./question-cycle";
import { reject } from "./reject";
import type { Action, GameState, Participant, Session, Step } from "./types";

type Configure = Extract<Action, { type: "configure" }>;

/** Puts everyone where the new settings say they belong. Nobody else moves. */
function regroup(session: Session): Participant[] {
    const { groupCount, assignmentMode } = session.settings;

    // Their group has gone.
    const participants = session.participants.map((p) =>
        p.groupIndex !== null && p.groupIndex >= groupCount ? { ...p, groupIndex: null } : p,
    );
    if (assignmentMode === "self_select") return participants;

    // Auto: place whoever has no group, in the order they joined.
    const counts = memberCounts({ ...session, participants });
    return participants.map((p) => {
        if (p.removed || p.groupIndex !== null) return p;
        const groupIndex = autoAssignGroup(counts);
        counts[groupIndex] = (counts[groupIndex] ?? 0) + 1;
        return { ...p, groupIndex };
    });
}

/** The host's `host:configure`: all the session settings at once (spec §2.3). */
export function configure(state: GameState, action: Configure, now: number): Step {
    if (state.phase === "idle" || state.phase === "loaded") return reject(state, "wrong_state");
    if (state.phase === "ended" || state.phase === "submitted") {
        return reject(state, "session_ended");
    }
    if (!BETWEEN_QUESTIONS.includes(state.phase)) return reject(state, "wrong_state");

    const { groupMin, groupMax } = state.exercise.exercise;
    const parsed = sessionSettingsSchema({ min: groupMin, max: groupMax }).safeParse(
        action.settings,
    );
    if (!parsed.success) return reject(state, "invalid_payload");
    const settings = parsed.data;

    // Once the game has started the number of groups is fixed.
    if (hasStarted(state) && settings.groupCount !== state.settings.groupCount) {
        return reject(state, "wrong_state");
    }

    const changed = { ...state, settings };
    const next = { ...changed, participants: regroup(changed) };

    // A new timing counts from now, so the game never jumps on the moment it is saved.
    const retimed =
        settings.advanceMode !== state.settings.advanceMode ||
        settings.autopilotDelayS !== state.settings.autopilotDelayS;

    return {
        state: next.phase === "question_closed" && retimed ? { ...next, closedAt: now } : next,
        events: [{ type: "settings_changed" }],
    };
}
