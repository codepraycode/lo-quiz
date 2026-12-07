// The game PIN: six digits that take a student from the Lo! Quiz website to the quiz that is on
// in their room (spec §2.9). Every screen uses these helpers, so a PIN is always written,
// read and compared the same way.
import { z } from "zod";

export const GAME_PIN_LENGTH = 6;

/** One PIN, as it is stored and compared: digits only, never starting with 0. */
export const gamePinSchema = z.string().regex(/^[1-9]\d{5}$/);

/**
 * The PIN of a session. It comes from the session's id, so it is the same on every screen, and
 * it is still the same when the laptop restarts and carries on with the game.
 */
export function gamePin(sessionId: string): string {
    // The first eight characters of an id are random: that is plenty to spread over 900,000.
    const number = Number.parseInt(sessionId.replace(/-/g, "").slice(0, 8), 16);
    const spread = Number.isNaN(number) ? 0 : number % 900_000;
    return String(100_000 + spread);
}

/** What a student typed, as a PIN. Spaces and dashes are fine. null if it can't be one. */
export function normaliseGamePin(input: string): string | null {
    const digits = input.replace(/[\s-]/g, "");
    const pin = gamePinSchema.safeParse(digits);
    return pin.success ? pin.data : null;
}

/** For reading aloud and on the TV: `482 913`. */
export function formatGamePin(pin: string): string {
    return `${pin.slice(0, 3)} ${pin.slice(3)}`;
}
