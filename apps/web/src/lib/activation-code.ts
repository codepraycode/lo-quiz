// Making and hashing activation codes (spec §5.1). Server code only.
import { createHash, randomInt } from "node:crypto";
import { ACTIVATION_ALPHABET, ACTIVATION_CODE_LENGTH } from "@lo-quiz/shared";

/** `pick(n)` gives a fair random number from 0 to n-1. */
export function generateActivationCode(pick: (below: number) => number = randomInt): string {
    return Array.from(
        { length: ACTIVATION_CODE_LENGTH },
        () => ACTIVATION_ALPHABET[pick(ACTIVATION_ALPHABET.length)],
    ).join("");
}

/** Only this is stored. Pass a code that `normaliseActivationCode` has tidied. */
export function hashActivationCode(code: string): string {
    return createHash("sha256").update(code).digest("hex");
}
