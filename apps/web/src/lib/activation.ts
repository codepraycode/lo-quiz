// `POST /api/console/activate` (spec §5.1), apart from the request and the database so it
// can be tested. Server code only.
import { activateRequestSchema, checkEligibility, type DeviceProfile } from "@lo-quiz/shared";
import { hashActivationCode } from "./activation-code";
import { type Answer, refuse } from "./api";
import { hashCredential, newCredential } from "./credential";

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

const BAD_CODE = "That code is wrong, used or older than 15 minutes.";

/** Whether a revoked laptop has this fingerprint: such a computer is never activated again. */
export type WasRevoked = (fingerprint: string) => Promise<boolean>;

export async function activate(
    input: unknown,
    register: Register,
    wasRevoked: WasRevoked = async () => false,
): Promise<Answer<{ deviceId: string; credential: string }>> {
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
    // Before the code is used, so a refused laptop keeps it for another one.
    if (await wasRevoked(fingerprint)) {
        return refuse(
            403,
            "device_revoked",
            "This laptop was revoked and can't be activated again.",
        );
    }
    const credential = newCredential();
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
