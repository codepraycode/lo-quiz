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
    "device_revoked",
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
    /** Only answered, so the phone can time the reply. */
    "net:ping": nothing,
} as const;

export const hostMessages = {
    /** Accepted only from a browser on the laptop. */
    "host:setPin": z.object({ pin: hostPinSchema }),
    /** Lists the exercises on this laptop and the remembered Wi-Fi name. */
    "host:exercises": nothing,
    /**
     * `file` is a file name, or the exercise's id for a downloaded one. `settings` is checked
     * by the engine against the exercise.
     */
    "host:openLobby": z.object({
        file: z.string().min(1).max(255),
        downloaded: z.boolean().default(false),
        settings: z.unknown(),
    }),
    /** What the cloud has ready to download. Only between games. */
    "host:cloudExercises": nothing,
    /** Downloads or refreshes one exercise. Only between games. */
    "host:download": z.object({ exerciseId: z.guid() }),
    /** Results still to reach the cloud. */
    "host:results": nothing,
    /** Tries them all again now, refused ones too. Only between games. */
    "host:sendResults": nothing,
    /** Writes one as a file on the laptop, for an admin to upload. */
    "host:saveResults": z.object({ sessionId: z.guid() }),
    /** Both are for the dashboard on the laptop only. */
    "host:oldGames": nothing,
    "host:deleteOldGames": nothing,
    /** Whether this laptop is activated, and what the cloud last said about it. */
    "host:cloud": nothing,
    /** Asks the cloud again. Only between games. */
    "host:checkCloud": nothing,
    /** What the start-up check found wrong with this laptop (spec §5.2). */
    "host:preflight": nothing,
    /** Only between games, so a running one never waits on the internet. */
    "host:activate": z.object({ code: z.string().max(40) }),
    /** For the TV's joining code: a password, `open` for none, or `password: ""` to remove it. */
    "host:setWifiName": z.object({
        wifiName: z.string().trim().max(32),
        password: z.string().max(63).optional(),
        open: z.boolean().optional(),
    }),
    /** Online joining: `on` turns it on or off; without it, only asks. Laptop only. */
    "host:online": z.object({ on: z.boolean().optional() }),
    /** How well the laptop reaches the cloud. */
    "host:internet": nothing,
    /** Stops the whole program, between games. Laptop only. */
    "host:quit": nothing,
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

/** An exercise on this laptop: a file in the folder, or one downloaded from the cloud. */
const onLaptop = { file: z.string(), downloaded: z.boolean() };
export const exerciseFileSchema = z.union([
    z.object({
        ...onLaptop,
        title: z.string(),
        date: z.string(),
        questionCount: z.int(),
        /** Why a downloaded exercise may not be played just now. */
        blocked: z.string().optional(),
    }),
    /** One that can't be read, and why. */
    z.object({ ...onLaptop, problem: z.string() }),
]);
export type ExerciseFile = z.infer<typeof exerciseFileSchema>;

export const exercisesReplySchema = z.discriminatedUnion("ok", [
    success.extend({
        exercises: z.array(exerciseFileSchema),
        wifiName: z.string(),
        wifiQr: z.boolean(),
    }),
    failure,
]);
export type ExercisesReply = z.infer<typeof exercisesReplySchema>;

export const cloudExercisesReplySchema = z.discriminatedUnion("ok", [
    success.extend({
        /** False when there is nothing to offer; the cloud status says why. */
        usable: z.boolean(),
        exercises: z.array(
            z.object({
                id: z.guid(),
                title: z.string(),
                date: z.string(),
                questionCount: z.int(),
                packageVersion: z.int(),
                /** The version already on this laptop. */
                downloadedVersion: z.int().nullable(),
            }),
        ),
        problems: z.array(z.string()),
    }),
    failure,
]);
export type CloudExercisesReply = z.infer<typeof cloudExercisesReplySchema>;

export const downloadReplySchema = z.discriminatedUnion("ok", [
    success.extend({ problems: z.array(z.string()) }),
    failure,
]);

export const resultsReplySchema = z.discriminatedUnion("ok", [
    success.extend({
        /** The game on screen has reached the cloud. */
        sent: z.boolean(),
        waiting: z.array(
            z.object({
                sessionId: z.guid(),
                title: z.string(),
                date: z.string(),
                /** The cloud won't take it as it is. */
                refused: z.boolean(),
                /** Why the last try failed. */
                problem: z.string().nullable(),
            }),
        ),
    }),
    failure,
]);
export type ResultsReply = z.infer<typeof resultsReplySchema>;

export const saveResultsReplySchema = z.discriminatedUnion("ok", [
    success.extend({ path: z.string().nullable() }),
    failure,
]);

/** How many old games could be deleted. */
export const oldGamesReplySchema = z.discriminatedUnion("ok", [
    success.extend({ count: z.number().int().min(0) }),
    failure,
]);

/** The reply to the cloud messages. `ok` means the console dealt with the message. */
export const cloudReplySchema = z.discriminatedUnion("ok", [
    success.extend({
        activated: z.boolean(),
        /** May use the cloud, and exercises downloaded from it (spec §5.2). */
        usable: z.boolean(),
        /** An admin has revoked this laptop. It can't open a game or be activated again. */
        revoked: z.boolean(),
        /** Why not, or why the last try failed. */
        problems: z.array(z.string()),
        warnings: z.array(z.string()),
        /** Set when a newer console can be downloaded. */
        updateUrl: z.string().nullable(),
    }),
    failure,
]);
export type CloudReply = z.infer<typeof cloudReplySchema>;

/** What the pre-flight check found, in plain words. Empty when all is well. */
export const preflightReplySchema = z.discriminatedUnion("ok", [
    success.extend({ warnings: z.array(z.string()) }),
    failure,
]);
export type PreflightReply = z.infer<typeof preflightReplySchema>;

/** The bars to show, or null if it hasn't been measured. */
export const internetReplySchema = z.discriminatedUnion("ok", [
    success.extend({
        level: z.union([z.literal([0, 1, 2, 3, 4]), z.null()]),
    }),
    failure,
]);

export const onlineReplySchema = z.discriminatedUnion("ok", [
    /** `onlineUrl` is empty while off; `problem` says why it couldn't be turned on. */
    success.extend({ onlineUrl: z.string(), problem: z.string().nullable() }),
    failure,
]);
