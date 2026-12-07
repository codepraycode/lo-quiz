// Which quizzes are on right now (spec §5 and §6.4). Server code only. Storage is passed in, so
// the rules can be tested without a database.
import {
    HEARTBEAT,
    heartbeatRequestSchema,
    type JoinStatus,
    normaliseGamePin,
    openSessionRequestSchema,
    type SessionSettings,
} from "@lo-quiz/shared";
import { z } from "zod";
import { type Answer, refuse } from "./api";

export type StoredSession = { exercise_id: string; device_id: string; status: string };

export type LiveStore = {
    exerciseStatus: (exerciseId: string) => Promise<string | null>;
    findSession: (sessionId: string) => Promise<StoredSession | null>;
    /** Ends this exercise's live sessions that haven't been heard from since `before`. */
    endSilent: (exerciseId: string, before: Date) => Promise<void>;
    /** "taken": the exercise already has a live session. */
    create: (session: {
        id: string;
        exercise_id: string;
        device_id: string;
        settings: SessionSettings;
    }) => Promise<"created" | "taken">;
    /** Changes this device's session, unless its results have arrived. */
    beat: (
        sessionId: string,
        deviceId: string,
        values: { status: "live" | "ended"; live_state: unknown; last_heartbeat_at: string },
    ) => Promise<"saved" | "missing" | "taken">;
    liveSince: (since: Date) => Promise<{ title: string; live_state: unknown }[]>;
};

const ok = (data: unknown): Answer<unknown> => ({ status: 200, body: { ok: true, data } });
const TAKEN = () =>
    refuse(409, "session_live", "Another session of this exercise is already live.");
const BAD = () => refuse(400, "invalid_payload", "The request wasn't understood.");

/** The lobby has opened on a laptop. */
export async function openSession(
    input: unknown,
    deviceId: string,
    store: LiveStore,
    now = Date.now(),
): Promise<Answer<unknown>> {
    const parsed = openSessionRequestSchema.safeParse(input);
    if (!parsed.success) return BAD();
    const { exerciseId, sessionId, settings } = parsed.data;

    const status = await store.exerciseStatus(exerciseId);
    // A played exercise may be played again.
    if (status !== "ready" && status !== "played") {
        return refuse(404, "not_available", "That exercise isn't ready.");
    }

    const existing = await store.findSession(sessionId);
    if (existing) {
        // Said again, as after a restart. Someone else's id is not theirs to take.
        const accepted =
            existing.device_id === deviceId &&
            existing.exercise_id === exerciseId &&
            existing.status !== "submitted";
        return ok({ accepted });
    }

    // A laptop that crashed or lost power doesn't block the next one for ever.
    await store.endSilent(exerciseId, new Date(now - HEARTBEAT.liveForMs));
    const made = await store.create({
        id: sessionId,
        exercise_id: exerciseId,
        device_id: deviceId,
        settings,
    });
    return made === "taken" ? TAKEN() : ok({ accepted: true });
}

export async function receiveHeartbeat(
    sessionId: string,
    input: unknown,
    deviceId: string,
    store: LiveStore,
    now = Date.now(),
): Promise<Answer<unknown>> {
    const id = z.guid().safeParse(sessionId);
    const beat = heartbeatRequestSchema.safeParse(input);
    if (!id.success || !beat.success) return BAD();

    const over = beat.data.phase === "ended" || beat.data.phase === "submitted";
    const saved = await store.beat(id.data, deviceId, {
        status: over ? "ended" : "live",
        live_state: beat.data,
        last_heartbeat_at: new Date(now).toISOString(),
    });
    if (saved === "taken") return TAKEN();
    if (saved === "missing") return refuse(404, "not_available", "No such session.");
    return ok({});
}

/** What the public join page is told: a title, a Wi-Fi name and links. Nothing else. */
export async function joinStatus(store: LiveStore, now = Date.now()): Promise<JoinStatus> {
    return joinList(store, now);
}

/**
 * The live quizzes with this game PIN, for a student who typed it on the home page. Usually one.
 * It is told no more than the join page is. null if what was typed can't be a PIN.
 */
export async function joinByPin(
    store: LiveStore,
    typed: string,
    now = Date.now(),
): Promise<JoinStatus | null> {
    const pin = normaliseGamePin(typed);
    if (!pin) return null;
    return joinList(store, now, pin);
}

async function joinList(store: LiveStore, now: number, pin?: string): Promise<JoinStatus> {
    const sessions = await store.liveSince(new Date(now - HEARTBEAT.liveForMs));
    return {
        quizzes: sessions.flatMap(({ title, live_state }) => {
            const state = heartbeatRequestSchema.safeParse(live_state);
            if (!state.success || (pin && state.data.pin !== pin)) return [];
            const { wifiName, localUrl, onlineUrl } = state.data;
            return [{ title, wifiName, localUrl, ...(onlineUrl && { onlineUrl }) }];
        }),
    };
}
