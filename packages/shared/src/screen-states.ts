// The `state` message: everything one screen may show right now (spec §2.8, §4.2).
// Strict objects: a field that isn't listed here fails the check instead of slipping through.
import { z } from "zod";
import { gamePinSchema } from "./game-pin";
import { QUESTION_TYPE_RULES, type QuestionType } from "./question";
import { ADVANCE_MODES, ASSIGNMENT_MODES, REVEAL_MODES } from "./settings";

const count = z.int().min(0);
const questionType = z.enum(Object.keys(QUESTION_TYPE_RULES) as [QuestionType, ...QuestionType[]]);
const text = z.string().nullable();

const group = z.strictObject({ name: z.string(), members: count });

const standing = z.strictObject({
    groupIndex: count,
    name: z.string(),
    /** Not rounded: show it with `formatScore`. */
    total: z.number(),
    position: z.int().min(1),
});

const lobby = z.strictObject({
    screen: z.literal("lobby"),
    exercise: z.strictObject({
        title: z.string(),
        date: z.string(),
        lessonNo: z.int().nullable(),
        lessonTopic: text,
        biblePassage: text,
    }),
    branding: z.strictObject({ churchName: text }),
    registered: count,
    groups: z.array(group),
    /**
     * Added by the console: the QR code's address and the Wi-Fi name. The game PIN and the
     * website to type it on are there only when the cloud knows about this quiz, so that a PIN
     * is never shown that wouldn't work.
     */
    join: z
        .strictObject({
            url: text,
            wifiName: z.string(),
            /** The text of a QR code that joins the Wi-Fi, if the host gave its password. */
            wifiQr: z.string().optional(),
            /** Where students outside the room join, if the host turned that on. */
            onlineUrl: z.string().optional(),
            pin: gamePinSchema.nullable(),
            site: text,
        })
        .optional(),
    paused: z.boolean().optional(),
});

const questionReady = z.strictObject({
    screen: z.literal("question_ready"),
    index: count,
    total: count,
    /** Left out while paused. */
    startsAt: z.number().optional(),
    paused: z.boolean().optional(),
});

const openFields = {
    screen: z.literal("question_open"),
    index: count,
    total: count,
    type: questionType,
    prompt: z.string(),
    options: z.array(z.string()),
    imageUrl: text,
    endsAt: z.number(),
};

const closedFields = {
    screen: z.literal("question_closed"),
    index: count,
    total: count,
    type: questionType,
    prompt: z.string(),
    options: z.array(z.string()),
    /** How many chose each option. */
    distribution: z.array(count),
    skipped: z.boolean(),
    /** Only when it may be shown. */
    correct: count.optional(),
    /** In group order. null shows as "—". */
    groupScores: z.array(z.number().nullable()),
    standings: z.array(standing),
    paused: z.boolean().optional(),
};

const endedFields = {
    screen: z.literal("ended"),
    standings: z.array(standing),
    podium: z.array(standing),
};

const waiting = z.strictObject({ screen: z.literal("waiting") });
const answerCount = { answered: count, eligible: count };

/** Whether the TV may make a noise (spec §2.3). */
const sound = z.boolean();

export const tvStateSchema = z.discriminatedUnion("screen", [
    waiting,
    lobby.extend({ sound }),
    questionReady.extend({ sound }),
    z.strictObject({ ...openFields, ...answerCount, sound }),
    z.strictObject({ ...closedFields, sound }),
    z.strictObject(endedFields),
]);
export type TvState = z.infer<typeof tvStateSchema>;

const you = { fullName: z.string(), group: text };
const own = z.strictObject(you);

export const playerStateSchema = z.discriminatedUnion("screen", [
    waiting,
    z.strictObject({ screen: z.literal("join") }),
    z.strictObject({ screen: z.literal("removed") }),
    z.strictObject({
        screen: z.literal("choose_group"),
        canChoose: z.boolean(),
        groups: z.array(group),
    }),
    z.strictObject({ screen: z.literal("lobby"), you: own }),
    z.strictObject({ screen: z.literal("paused"), you: own }),
    questionReady.omit({ paused: true }).extend({ you: own }),
    z.strictObject({
        ...openFields,
        you: z.strictObject({ ...you, canAnswer: z.boolean(), option: count.nullable() }),
    }),
    z.strictObject({
        ...closedFields,
        you: z.strictObject({
            ...you,
            eligible: z.boolean(),
            answered: z.boolean(),
            correct: z.boolean().optional(),
            position: z.int().nullable(),
        }),
    }),
    z.strictObject({
        ...endedFields,
        you: z.strictObject({ ...you, position: z.int().nullable() }),
    }),
]);
export type PlayerState = z.infer<typeof playerStateSchema>;

const dashboard = {
    settings: z.strictObject({
        groupCount: z.int(),
        groupNames: z.array(z.string()),
        assignmentMode: z.enum(ASSIGNMENT_MODES),
        revealMode: z.enum(REVEAL_MODES),
        advanceMode: z.enum(ADVANCE_MODES),
        autopilotDelayS: z.int(),
        getReadyS: z.int(),
        lateJoining: z.boolean(),
        tvSound: z.boolean(),
    }),
    groupLimits: z.strictObject({ min: z.int(), max: z.int() }),
    participants: z.array(
        z.strictObject({
            id: z.guid(),
            fullName: z.string(),
            groupIndex: count.nullable(),
            /** Last 4 digits of the phone number. */
            phoneEnd: z.string().length(4),
        }),
    ),
};

export const hostStateSchema = z.discriminatedUnion("screen", [
    waiting,
    lobby.extend(dashboard),
    questionReady.extend(dashboard),
    z.strictObject({
        ...openFields,
        ...answerCount,
        byGroup: z.array(z.strictObject(answerCount)),
        correct: count.optional(),
        ...dashboard,
    }),
    z.strictObject({ ...closedFields, ...dashboard }),
    z.strictObject({ ...endedFields, ...dashboard }),
]);
export type HostState = z.infer<typeof hostStateSchema>;
