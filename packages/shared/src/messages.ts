// Messages from the screens to the console, and the replies (spec §4.2).
import { z } from "zod";
import { hostPinSchema } from "./settings";

export const ERROR_CODES = [
    "protocol_mismatch",
    "invalid_payload",
    "invalid_name",
    "invalid_phone",
    "lobby_closed",
    "session_ended",
    "late",
    "duplicate",
    "not_eligible",
    "bad_pin",
    "locked_out",
    "pin_not_set",
    "laptop_only",
    "wrong_state",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

// Only a size limit here: the engine applies the name and phone rules, with their own codes.
const typed = z.string().max(200);
const index = z.int().min(0);
const participantId = z.guid();
const nothing = z.object({}).optional();

export const playerMessages = {
    "player:register": z.object({ fullName: typed, phone: typed }),
    "player:resume": z.object({ sessionToken: typed.min(1) }),
    "group:choose": z.object({ groupIndex: index }),
    "answer:submit": z.object({ questionIndex: index, option: index }),
} as const;

export const hostMessages = {
    /** Accepted only from a browser on the laptop. */
    "host:setPin": z.object({ pin: hostPinSchema }),
    /** Lists the exercise files and the remembered Wi-Fi name. */
    "host:exercises": nothing,
    /** `settings` is checked by the engine against the exercise. */
    "host:openLobby": z.object({ file: z.string().min(1).max(255), settings: z.unknown() }),
    /** Whether this laptop is activated, and what the cloud last said about it. */
    "host:cloud": nothing,
    /** Asks the cloud again. Only between games. */
    "host:checkCloud": nothing,
    /** Only between games, so a running one never waits on the internet. */
    "host:activate": z.object({ code: z.string().max(40) }),
    "host:setWifiName": z.object({ wifiName: z.string().trim().max(32) }),
    "host:configure": z.object({ settings: z.unknown() }),
    "host:start": nothing,
    "host:next": nothing,
    "host:skip": nothing,
    "host:pause": nothing,
    "host:resume": nothing,
    "host:end": nothing,
    "host:newGame": nothing,
    "host:moveParticipant": z.object({ participantId, groupIndex: index }),
    "host:removeParticipant": z.object({ participantId }),
} as const;

export type PlayerEvent = keyof typeof playerMessages;
export type HostEvent = keyof typeof hostMessages;

// Every message above is answered (acknowledged) with one of these.
const failure = z.object({ ok: z.literal(false), code: z.enum(ERROR_CODES) });
const success = z.object({ ok: z.literal(true) });

export const replySchema = z.discriminatedUnion("ok", [success, failure]);
export type Reply = z.infer<typeof replySchema>;

export const registerReplySchema = z.discriminatedUnion("ok", [
    success.extend({ participantId, sessionToken: z.string() }),
    failure,
]);
export type RegisterReply = z.infer<typeof registerReplySchema>;

export const exerciseFileSchema = z.union([
    z.object({ file: z.string(), title: z.string(), date: z.string(), questionCount: z.int() }),
    /** A file that can't be played, and why. */
    z.object({ file: z.string(), problem: z.string() }),
]);
export type ExerciseFile = z.infer<typeof exerciseFileSchema>;

export const exercisesReplySchema = z.discriminatedUnion("ok", [
    success.extend({ exercises: z.array(exerciseFileSchema), wifiName: z.string() }),
    failure,
]);
export type ExercisesReply = z.infer<typeof exercisesReplySchema>;

/** The reply to the cloud messages. `ok` means the console dealt with the message. */
export const cloudReplySchema = z.discriminatedUnion("ok", [
    success.extend({
        activated: z.boolean(),
        /** May use the cloud, and exercises downloaded from it (spec §5.2). */
        usable: z.boolean(),
        /** Why not, or why the last try failed. */
        problems: z.array(z.string()),
        warnings: z.array(z.string()),
        /** Set when a newer console can be downloaded. */
        updateUrl: z.string().nullable(),
    }),
    failure,
]);
export type CloudReply = z.infer<typeof cloudReplySchema>;
