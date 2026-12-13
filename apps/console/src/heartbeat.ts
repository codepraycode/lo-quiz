// Tells the cloud that a quiz is on, for the public join page (spec §5 and §6.4). It only
// reports: nothing here can delay or stop a game, and nothing is sent while a question is open
// or about to open.

import {
    gamePin,
    HEARTBEAT,
    type heartbeatRequestSchema,
    openSessionResponseSchema,
} from "@lo-quiz/shared";
import type { z } from "zod";
import type { Cloud } from "./cloud";
import type { GameState } from "./engine/types";
import type { Game } from "./game";

type Body = z.input<typeof heartbeatRequestSchema>;
type Join = { url: string | null; wifiName: string; onlineUrl?: string };

/** The only phases in which anything is sent. */
const QUIET = new Set([
    "idle",
    "loaded",
    "lobby",
    "question_closed",
    "paused",
    "ended",
    "submitted",
]);

// An intersection, not `Extract`: the lobby shares one union member with `question_open`
// (see `PlainPhase`), which `Extract` would leave out.
type LiveState = GameState & { phase: "lobby" | "question_closed" | "paused" };
const isLive = (state: GameState): state is LiveState =>
    state.phase === "lobby" || state.phase === "question_closed" || state.phase === "paused";

function bodyFor(state: LiveState, localUrl: string, wifiName: string, onlineUrl?: string): Body {
    const { settings, participants, phase } = state;
    const here = participants.filter((p) => !p.removed);
    // Asked of `state` itself, so that `resumeTo` is known to be there when paused.
    const inLobby =
        state.phase === "lobby" || (state.phase === "paused" && state.resumeTo === "lobby");
    return {
        phase,
        wifiName,
        localUrl,
        ...(onlineUrl && { onlineUrl }),
        pin: gamePin(state.sessionId),
        lobbyOpen: inLobby || settings.lateJoining,
        registered: here.length,
        groups: settings.groupNames.map((name, index) => ({
            name,
            members: here.filter((p) => p.groupIndex === index).length,
        })),
    };
}

type Options = {
    game: Game;
    cloud: Cloud;
    join: () => Join;
    /** Only a downloaded exercise exists in the cloud. */
    isDownloaded: (exerciseId: string) => boolean;
    /** Runs `fn` after `ms`. Returns a way to cancel it. */
    schedule?: (fn: () => void, ms: number) => () => void;
};

function later(fn: () => void, ms: number) {
    const timer = setTimeout(fn, ms);
    // A waiting heartbeat mustn't keep the program running.
    timer.unref();
    return () => clearTimeout(timer);
}

export function createHeartbeat({ game, cloud, join, isDownloaded, schedule = later }: Options) {
    /** The session the cloud has been told is live, with what was last said about it. */
    let told: { sessionId: string; body: Body | null } | null = null;
    let running: Promise<void> | null = null;
    let again = false;
    let cancel: (() => void) | undefined;
    let seen = "";

    const quiet = () => QUIET.has(game.state().phase);
    const post = (sessionId: string, body: Body) =>
        cloud.post(`/api/console/sessions/${sessionId}/heartbeat`, JSON.stringify(body));

    /** Says what there is to say. Returns how long to wait before the next, or null for none. */
    async function report(): Promise<number | null> {
        const state = game.state();
        if (!quiet()) return null;
        const live =
            isLive(state) && cloud.deviceId() !== null && isDownloaded(state.exercise.exercise.id)
                ? state
                : null;

        // The game the cloud was told about is over.
        if (told && told.sessionId !== live?.sessionId) {
            const { sessionId, body } = told;
            told = null;
            // If this is lost, the cloud notices the silence by itself.
            if (body) await post(sessionId, { ...body, phase: "ended", lobbyOpen: false });
            return live ? 0 : null;
        }
        if (!live) return null;

        const { url, wifiName, onlineUrl } = join();
        // On no network there is nowhere to send students.
        if (!url) return HEARTBEAT.everyMs;

        if (!told) {
            const { sessionId, settings } = live;
            const reply = await cloud.post(
                "/api/console/sessions",
                JSON.stringify({
                    exerciseId: live.exercise.exercise.id,
                    sessionId,
                    settings,
                }),
            );
            const accepted = reply.ok && openSessionResponseSchema.safeParse(reply.data);
            if (!accepted || !accepted.success || !accepted.data.accepted) return HEARTBEAT.retryMs;
            told = { sessionId, body: null };
            // A question may have opened while that was on its way.
            return 0;
        }

        const body = bodyFor(live, url, wifiName, onlineUrl);
        told.body = body;
        const reply = await post(told.sessionId, body);
        if (reply.ok) return HEARTBEAT.everyMs;
        // The cloud has no such session: announce it again.
        if (reply.code === "not_available") told = null;
        return HEARTBEAT.retryMs;
    }

    /** One at a time. A change that arrives meanwhile is dealt with straight after. */
    function beat(): Promise<void> {
        if (running) {
            again = true;
            return running;
        }
        cancel?.();
        running = (async () => {
            let wait: number | null;
            do {
                again = false;
                wait = await report();
            } while (again || wait === 0);
            if (wait !== null) cancel = schedule(() => void beat(), wait);
        })()
            .catch((error) => console.error("Reporting the game to the cloud failed:", error))
            .finally(() => {
                running = null;
            });
        return running;
    }

    function onChange() {
        const state = game.state();
        const now = `${state.phase}:${"sessionId" in state ? state.sessionId : ""}`;
        // Registrations and the like wait for the next heartbeat.
        if (now === seen) return;
        seen = now;
        if (quiet()) void beat();
        else cancel?.();
    }

    game.subscribe(onChange);
    // A recovered game is already under way.
    onChange();

    return { beat };
}
