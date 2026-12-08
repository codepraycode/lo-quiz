// The `/play` and `/screen` channels (spec §4). Screens send intentions; the engine decides.

import { randomBytes, randomUUID } from "node:crypto";
import {
    type ErrorCode,
    gamePin,
    handshakeSchema,
    type PlayerState,
    playerMessages,
    type TvState,
} from "@lo-quiz/shared";
import type { Namespace, Server, Socket } from "socket.io";
import type { z } from "zod";
import { playerView, tvView } from "./engine/views";
import type { Game } from "./game";
import type { ImageLinks } from "./image-links";

export type Context = {
    game: Game;
    images: ImageLinks;
    /** What the QR code and the lobby show. */
    join: () => { url: string | null; wifiName: string; wifiQr?: string; onlineUrl?: string };
    /** The website where students type the game PIN, if the cloud knows about this exercise. */
    site: (exerciseId: string) => string | null;
};

export type ReplyBody = { ok: true; [key: string]: unknown } | { ok: false; code: ErrorCode };

export const fail = (code: ErrorCode) => ({ ok: false as const, code });

/** Puts web addresses where a view still has paths on the laptop. */
export function withImageUrls<T extends object>(view: T, images: ImageLinks): T {
    const result = { ...view } as Record<string, unknown>;
    if ("imageUrl" in view) result.imageUrl = images.urlFor(view.imageUrl as string | null);
    return result as T;
}

/**
 * Listens for one message: checks its payload, then replies. Nothing a screen sends
 * (or leaves out) can crash the console.
 */
export function handle<S extends z.ZodType>(
    socket: Socket,
    event: string,
    schema: S,
    run: (payload: z.output<S>) => ReplyBody | Promise<ReplyBody>,
) {
    socket.on(event, async (...args: unknown[]) => {
        const last = args.at(-1);
        const reply = typeof last === "function" ? (last as (body: ReplyBody) => void) : () => {};
        const payload = typeof args[0] === "function" ? undefined : args[0];

        const parsed = schema.safeParse(payload);
        if (!parsed.success) return reply(fail("invalid_payload"));
        try {
            reply(await run(parsed.data));
        } catch (error) {
            console.error(`${event} failed:`, error);
            reply(fail("wrong_state"));
        }
    });
}

/** Sends a state, unless this screen already has exactly that. */
export function sendState(socket: Socket, state: object) {
    const text = JSON.stringify(state);
    if (socket.data.sent === text) return;
    socket.data.sent = text;
    socket.emit("state", state);
}

export function onProtocol(namespace: Namespace) {
    namespace.use((socket, next) => {
        const handshake = handshakeSchema.safeParse(socket.handshake.auth);
        next(handshake.success ? undefined : new Error("protocol_mismatch"));
    });
}

/** What the lobby shows for joining: the QR code's address, the Wi-Fi and, if it works, the game PIN. */
export function withJoin<T extends { screen: string }>(view: T, { game, join, site }: Context) {
    const state = game.state();
    // Only a game that has begun has a session, and so a PIN. The lobby is always in one.
    if (view.screen !== "lobby" || !("sessionId" in state)) return view;
    // The cloud finds a quiz by its PIN only if the laptop has told it about the quiz.
    const where = site(state.exercise.exercise.id);
    return {
        ...view,
        join: { ...join(), pin: where ? gamePin(state.sessionId) : null, site: where },
    };
}

export function tvState(context: Context): TvState {
    const { game, images } = context;
    return withJoin(withImageUrls(tvView(game.state()), images), context) as TvState;
}

const playerState = ({ game, images }: Context, participantId: string | null): PlayerState =>
    withImageUrls(playerView(game.state(), participantId), images);

function participantByToken({ game }: Context, token: string | undefined) {
    const state = game.state();
    if (!token || state.phase === "idle" || state.phase === "loaded") return undefined;
    return state.participants.find((p) => p.sessionToken === token);
}

function playerChannel(namespace: Namespace, context: Context) {
    const { game } = context;
    const update = (socket: Socket) =>
        sendState(socket, playerState(context, socket.data.participantId ?? null));

    onProtocol(namespace);
    namespace.on("connection", (socket) => {
        socket.emit("sync:clock", { serverNow: game.now() });
        const token = socket.handshake.auth.sessionToken;
        socket.data.participantId = participantByToken(context, token)?.id;
        update(socket);

        /** For messages that only someone who has joined can send. */
        const asParticipant = (run: (participantId: string) => ReturnType<Game["apply"]>) => {
            const { participantId } = socket.data;
            if (!participantId) return fail("not_eligible");
            const applied = run(participantId);
            if (!applied.ok) return applied;
            update(socket);
            return { ok: true as const };
        };

        handle(
            socket,
            "player:register",
            playerMessages["player:register"],
            ({ fullName, phone }) => {
                const applied = game.apply({
                    type: "register",
                    participantId: randomUUID(),
                    sessionToken: randomBytes(24).toString("base64url"),
                    fullName,
                    phone,
                });
                if (!applied.ok) return applied;

                // New, or the participant who already had this number.
                const [event] = applied.events;
                const state = game.state();
                const participant =
                    event && "participantId" in event && "participants" in state
                        ? state.participants.find((p) => p.id === event.participantId)
                        : undefined;
                if (!participant) return fail("wrong_state");

                socket.data.participantId = participant.id;
                update(socket);
                const { id, sessionToken } = participant;
                return { ok: true, participantId: id, sessionToken };
            },
        );

        handle(socket, "net:ping", playerMessages["net:ping"], () => ({ ok: true }));

        handle(socket, "player:resume", playerMessages["player:resume"], ({ sessionToken }) => {
            const participant = participantByToken(context, sessionToken);
            socket.data.participantId = participant?.id;
            update(socket);
            return participant ? { ok: true } : fail("not_eligible");
        });

        handle(socket, "group:choose", playerMessages["group:choose"], ({ groupIndex }) =>
            asParticipant((participantId) =>
                game.apply({ type: "choose_group", participantId, groupIndex }),
            ),
        );

        handle(
            socket,
            "answer:submit",
            playerMessages["answer:submit"],
            ({ questionIndex, option }) =>
                asParticipant((participantId) =>
                    game.apply({ type: "answer", participantId, questionIndex, option }),
                ),
        );
    });

    game.subscribe(() => {
        for (const socket of namespace.sockets.values()) update(socket);
    });
}

function screenChannel(namespace: Namespace, context: Context) {
    const { game } = context;

    onProtocol(namespace);
    namespace.on("connection", (socket) => {
        socket.emit("sync:clock", { serverNow: game.now() });
        sendState(socket, tvState(context));
    });
    game.subscribe(() => {
        const state = tvState(context);
        for (const socket of namespace.sockets.values()) sendState(socket, state);
    });
}

export function addChannels(io: Server, context: Context) {
    playerChannel(io.of("/play"), context);
    screenChannel(io.of("/screen"), context);
}
