// The engine's actions as saved on the laptop, checked again when read back (spec §7.2).
import { z } from "zod";

const text = z.string();
const number = z.number();
// The engine itself checks packages and settings.
const unchecked = z.json();

const plain = <T extends string>(type: T) => z.object({ type: z.literal(type) });

export const actionSchema = z.discriminatedUnion("type", [
    z.object({ type: z.literal("load_exercise"), package: unchecked }),
    z.object({ type: z.literal("open_lobby"), sessionId: text, settings: unchecked }),
    z.object({
        type: z.literal("register"),
        participantId: text,
        sessionToken: text,
        fullName: text,
        phone: text,
    }),
    z.object({ type: z.literal("configure"), settings: unchecked }),
    z.object({ type: z.literal("choose_group"), participantId: text, groupIndex: number }),
    z.object({ type: z.literal("move_participant"), participantId: text, groupIndex: number }),
    z.object({ type: z.literal("remove_participant"), participantId: text }),
    z.object({
        type: z.literal("answer"),
        participantId: text,
        questionIndex: number,
        option: number,
    }),
    plain("start"),
    plain("next"),
    plain("pause"),
    plain("resume"),
    plain("skip"),
    plain("end"),
    plain("results_received"),
    plain("tick"),
    plain("recover"),
]);
