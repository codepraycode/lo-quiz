// The laptop ↔ cloud API under `/api/console` (spec §5). Both sides check with these.
// The exercise package itself is in `exercise-package.ts`.
import { z } from "zod";
import { normaliseActivationCode } from "./activation";
import { deviceProfileSchema } from "./device";
import { EXERCISE_LIMITS } from "./exercise";
import { gamePinSchema } from "./game-pin";
import { fullNameSchema } from "./name";
import { QUESTION_LIMITS, questionSchema } from "./question";
import { sessionSettingsSchema } from "./settings";

// Not `z.uuid()`: Postgres also accepts ids like the ones in our sample data.
const id = z.guid();
const whole = z.int().min(0);
const version = z.string().min(1).max(50);
/** Milliseconds since 1970, as in the screen messages. */
const time = z.int().min(0);
const groupIndex = z
    .int()
    .min(0)
    .max(EXERCISE_LIMITS.maxGroups - 1);
const questionIndex = z.int().min(0);
const option = z
    .int()
    .min(0)
    .max(QUESTION_LIMITS.maxOptions - 1);

export const CONSOLE_HEADERS = {
    fingerprint: "X-LoQuiz-Fingerprint",
    version: "X-LoQuiz-Version",
} as const;

export const credentialSchema = z.string().regex(/^lqd_[A-Za-z0-9_-]{43}$/);

// Responses: `{ ok: true, data }` or `{ ok: false, code, message }`.

export const API_ERROR_CODES = [
    "invalid_payload",
    "invalid_code",
    "ineligible",
    "unauthorized",
    "device_mismatch",
    "device_revoked",
    "update_required",
    "not_available",
    "session_live",
    "inconsistent_results",
    "server_error",
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const apiErrorSchema = z.object({
    ok: z.literal(false),
    // Not the list above: an older laptop must still read a newer cloud's refusal.
    code: z.string(),
    message: z.string(),
    /** With `ineligible`. */
    reasons: z.array(z.string()).optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const apiResponseSchema = <Data extends z.ZodType>(data: Data) =>
    z.discriminatedUnion("ok", [z.object({ ok: z.literal(true), data }), apiErrorSchema]);

// POST /activate

export const activateRequestSchema = z.object({
    code: z.string().transform((value, ctx) => {
        const code = normaliseActivationCode(value);
        if (code === null) {
            ctx.addIssue({ code: "custom", message: "invalid_code" });
            return z.NEVER;
        }
        return code;
    }),
    deviceProfile: deviceProfileSchema,
});
export const activateResponseSchema = z.object({ deviceId: id, credential: credentialSchema });

// GET /status

export const statusResponseSchema = z.object({
    status: z.enum(["active", "revoked"]),
    latestVersion: version,
    minimumVersion: version,
    serverTime: time,
});

// GET /exercises

export const exerciseListSchema = z.array(
    z.object({
        id,
        title: z.string(),
        date: z.iso.date(),
        questionCount: whole,
        packageVersion: whole,
    }),
);

// POST /sessions

const settings = sessionSettingsSchema({ min: 1, max: EXERCISE_LIMITS.maxGroups });

export const openSessionRequestSchema = z.object({ exerciseId: id, sessionId: id, settings });
export const openSessionResponseSchema = z.object({ accepted: z.boolean() });

// POST /sessions/{id}/heartbeat

export const heartbeatRequestSchema = z.object({
    phase: z.enum([
        "lobby",
        "question_ready",
        "question_open",
        "question_closed",
        "paused",
        "ended",
        "submitted",
    ]),
    wifiName: z.string().max(32),
    localUrl: z.url({ protocol: /^https?$/ }).max(200),
    onlineUrl: z
        .url({ protocol: /^https$/ })
        .max(200)
        .optional(),
    /** What a student types on the website to find this quiz. Older laptops don't send it. */
    pin: gamePinSchema.optional(),
    lobbyOpen: z.boolean(),
    registered: whole,
    groups: z
        .array(z.object({ name: z.string().max(24), members: whole }))
        .max(EXERCISE_LIMITS.maxGroups),
});
export const heartbeatResponseSchema = z.object({});

/** Spec §5 and §6.4. */
export const HEARTBEAT = {
    everyMs: 5_000,
    /** After one that didn't get through. */
    retryMs: 30_000,
    /**
     * How long a session counts as live after its last heartbeat. None is sent while a question
     * is open, so this has to outlast the longest question (120 s).
     */
    liveForMs: 150_000,
} as const;

// GET /api/join/status and GET /api/join/pin/{pin} (spec §6.4). Public, so they hold nothing
// but this. A PIN that matches no live quiz gets an empty list.

export const joinStatusSchema = z.object({
    quizzes: z.array(
        z.object({
            title: z.string(),
            wifiName: heartbeatRequestSchema.shape.wifiName,
            localUrl: heartbeatRequestSchema.shape.localUrl,
            onlineUrl: heartbeatRequestSchema.shape.onlineUrl,
        }),
    ),
});
export type JoinStatus = z.infer<typeof joinStatusSchema>;

// POST /sessions/{id}/results

const playedQuestion = z.object({
    index: questionIndex,
    /** As played, so a later edit in the cloud can't change what happened. */
    question: z.intersection(questionSchema, z.object({ id })),
    skipped: z.boolean(),
    /** Participant id → group, as they were when the question opened. */
    eligible: z.record(id, groupIndex),
});

/**
 * Everything about a finished game (spec §5.4); also the results file. This checks shape only.
 * That the numbers follow from the answers is the cloud's re-check.
 */
export const resultsRecordSchema = z.object({
    sessionId: id,
    exerciseId: id,
    consoleVersion: version,
    /** The laptop that played it, so an uploaded file can be attributed. */
    deviceId: id.nullable(),
    startedAt: time,
    endedAt: time,
    settings,
    /** The questions that were opened, in order. */
    questions: z.array(playedQuestion).max(500),
    groups: z
        .array(z.object({ id: groupIndex, name: z.string().max(24) }))
        .max(EXERCISE_LIMITS.maxGroups),
    participants: z
        .array(
            z.object({
                id,
                fullName: fullNameSchema,
                phone: z.string().regex(/^\+234[789][01]\d{8}$/),
                group: groupIndex.nullable(),
                removed: z.boolean(),
            }),
        )
        .max(1000),
    answers: z
        .array(z.object({ participantId: id, questionIndex, option, receivedAt: time }))
        .max(100_000),
    groupResults: z
        .array(
            z.object({
                groupIndex,
                perQuestion: z.array(z.number().min(0).max(1).nullable()),
                total: z.number().min(0),
                position: z.int().min(1),
            }),
        )
        .max(EXERCISE_LIMITS.maxGroups),
});
export type ResultsRecord = z.infer<typeof resultsRecordSchema>;
export const resultsResponseSchema = z.object({ received: z.literal(true) });
