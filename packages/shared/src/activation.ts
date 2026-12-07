// The one-time code that activates a laptop (spec §5.1).

/** No 0/O or 1/I/L: a code is read off one screen and typed into another. */
export const ACTIVATION_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const ACTIVATION_CODE_LENGTH = 8;
export const ACTIVATION_CODE_TTL_MS = 15 * 60 * 1000;

const CODE = new RegExp(`^[${ACTIVATION_ALPHABET}]{${ACTIVATION_CODE_LENGTH}}$`);

/**
 * The code as it is hashed and compared, from however it was typed: small letters, spaces and
 * dashes are accepted. Returns null if it can't be a code.
 */
export function normaliseActivationCode(input: string): string | null {
    const code = input.replace(/[\s-]/g, "").toUpperCase();
    return CODE.test(code) ? code : null;
}
