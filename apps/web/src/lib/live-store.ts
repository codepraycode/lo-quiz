// The database behind live sessions. Server code only: it uses the service key.
import type { Json } from "./database.types";
import type { LiveStore } from "./live-sessions";
import { createServiceClient } from "./supabase/service";

// Postgres: a unique index was broken. Here, one live session per exercise.
const TAKEN = "23505";

const failed = (what: string, error: { message: string }) =>
    new Error(`Couldn't ${what}: ${error.message}`);

export const liveStore: LiveStore = {
    async exerciseStatus(exerciseId) {
        const { data, error } = await createServiceClient()
            .from("exercise")
            .select("status")
            .eq("id", exerciseId)
            .maybeSingle();
        if (error) throw failed("look up the exercise", error);
        return data?.status ?? null;
    },
    async findSession(sessionId) {
        const { data, error } = await createServiceClient()
            .from("session")
            .select("exercise_id, device_id, status")
            .eq("id", sessionId)
            .maybeSingle();
        if (error) throw failed("look up the session", error);
        return data;
    },
    async endSilent(exerciseId, before) {
        const time = before.toISOString();
        const { error } = await createServiceClient()
            .from("session")
            .update({ status: "ended" })
            .eq("exercise_id", exerciseId)
            .eq("status", "live")
            // One that never sent a heartbeat is measured from when it opened.
            .or(
                `last_heartbeat_at.lt.${time},and(last_heartbeat_at.is.null,started_at.lt.${time})`,
            );
        if (error) throw failed("end old sessions", error);
    },
    async create(session) {
        const { error } = await createServiceClient()
            .from("session")
            .insert({ ...session, settings: session.settings as unknown as NonNullable<Json> });
        if (error?.code === TAKEN) return "taken";
        if (error) throw failed("open the session", error);
        return "created";
    },
    async beat(sessionId, deviceId, values) {
        const { data, error } = await createServiceClient()
            .from("session")
            .update({ ...values, live_state: values.live_state as Json })
            .eq("id", sessionId)
            .eq("device_id", deviceId)
            .neq("status", "submitted")
            .select("id")
            .maybeSingle();
        if (error?.code === TAKEN) return "taken";
        if (error) throw failed("save a heartbeat", error);
        return data ? "saved" : "missing";
    },
    async liveSince(since) {
        const { data, error } = await createServiceClient()
            .from("session")
            .select("live_state, exercise!inner(title)")
            .eq("status", "live")
            .gt("last_heartbeat_at", since.toISOString())
            .order("started_at");
        if (error) throw failed("list live sessions", error);
        return data.map((row) => ({ title: row.exercise.title, live_state: row.live_state }));
    },
};
