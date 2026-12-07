import { z } from "zod";

/** Socket.IO protocol version (spec §4). Bump it when a message format changes. */
export const PROTOCOL_VERSION = 10;

export const handshakeSchema = z.object({
    v: z.literal(PROTOCOL_VERSION),
    /** A phone that has joined before. */
    sessionToken: z.string().max(200).optional(),
    /** The host dashboard's PIN. */
    pin: z.string().max(20).optional(),
});

export const syncClockSchema = z.object({ serverNow: z.number() });
export type SyncClock = z.infer<typeof syncClockSchema>;

/** Response of the console's `/health` route (spec §4.4). */
export const HEALTH_RESPONSE = { ok: true, app: "lo-quiz" } as const;
