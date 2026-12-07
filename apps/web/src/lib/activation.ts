// `POST /api/console/activate` (spec §5.1), apart from the request and the database so it
// can be tested. Server code only.
import { createHash, randomBytes } from "node:crypto";
import {
    type ApiErrorCode,
    activateRequestSchema,
    checkEligibility,
    type DeviceProfile,
} from "@lo-quiz/shared";
import { hashActivationCode } from "./activation-code";

export type NewDevice = {
    codeHash: string;
    name: string;
    /** Without the fingerprint, which has its own column. */
    profile: Omit<DeviceProfile, "fingerprint">;
    fingerprint: string;
    credentialHash: string;
};

/** The device's id, or null if the code is unknown, used or expired. */
export type Register = (device: NewDevice) => Promise<string | null>;

export type Answer = {
    status: number;
    body:
        | { ok: true; data: { deviceId: string; credential: string } }
        | { ok: false; code: ApiErrorCode; message: string; reasons?: string[] };
};

export const refuse = (
    status: number,
    code: ApiErrorCode,
    message: string,
    reasons?: string[],
): Answer => ({ status, body: { ok: false, code, message, ...(reasons && { reasons }) } });

const BAD_CODE = "That code is wrong, used or older than 15 minutes.";

/** What is stored of a credential. It is long and random, so a plain hash is enough. */
export const hashCredential = (credential: string) =>
    createHash("sha256").update(credential).digest("hex");

export async function activate(input: unknown, register: Register): Promise<Answer> {
    const parsed = activateRequestSchema.safeParse(input);
    if (!parsed.success) {
        return parsed.error.issues.every((issue) => issue.path[0] === "code")
            ? refuse(403, "invalid_code", BAD_CODE)
            : refuse(400, "invalid_payload", "The request wasn't understood.");
    }
    const { code, deviceProfile } = parsed.data;

    // Checked on the laptop too, but only this check can be trusted. A refused laptop
    // keeps its code.
    const { eligible, reasons } = checkEligibility(deviceProfile);
    if (!eligible) {
        return refuse(403, "ineligible", "This laptop can't run Lo! Quiz.", reasons);
    }

    const { fingerprint, ...profile } = deviceProfile;
    const credential = `lqd_${randomBytes(32).toString("base64url")}`;
    const deviceId = await register({
        codeHash: hashActivationCode(code),
        name: profile.deviceName.trim() || "Unnamed laptop",
        profile,
        fingerprint,
        credentialHash: hashCredential(credential),
    });
    if (!deviceId) return refuse(403, "invalid_code", BAD_CODE);

    // The only time the credential exists outside the laptop.
    return { status: 200, body: { ok: true, data: { deviceId, credential } } };
}
