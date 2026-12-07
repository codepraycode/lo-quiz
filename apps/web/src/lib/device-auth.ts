// Who is calling the laptop API (spec §5.1). Server code only.
import { CONSOLE_HEADERS, credentialSchema, versionStanding } from "@lo-quiz/shared";
import { type Answer, refuse } from "./api";
import { hashCredential } from "./credential";

export type StoredDevice = { id: string; fingerprint: string; status: "active" | "revoked" };

export type FindDevice = (credentialHash: string) => Promise<StoredDevice | null>;

type Result =
    | { ok: true; device: StoredDevice; consoleVersion: string }
    | { ok: false; answer: Answer };

/**
 * Checks the headers every request carries. A revoked device is still recognised: the route
 * decides what it may do, as the status check must tell it that it is revoked.
 */
export async function authenticateDevice(headers: Headers, find: FindDevice): Promise<Result> {
    const unknown = () => ({
        ok: false as const,
        answer: refuse(401, "unauthorized", "This laptop isn't recognised."),
    });

    const bearer = headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
    const credential = credentialSchema.safeParse(bearer);
    if (!credential.success) return unknown();

    const device = await find(hashCredential(credential.data));
    if (!device) return unknown();

    if (headers.get(CONSOLE_HEADERS.fingerprint) !== device.fingerprint) {
        const message = "This activation belongs to another computer.";
        return { ok: false, answer: refuse(403, "device_mismatch", message) };
    }

    const consoleVersion = headers.get(CONSOLE_HEADERS.version);
    if (!consoleVersion || consoleVersion.length > 50) {
        return { ok: false, answer: refuse(400, "invalid_payload", "The version is missing.") };
    }
    return { ok: true, device, consoleVersion };
}

/**
 * The same check, for requests only a laptop in good standing may make: revoked ones and
 * versions below the minimum are refused (spec §5.2).
 */
export async function authoriseDevice(
    headers: Headers,
    find: FindDevice,
    versions: { latest: string; minimum: string },
): Promise<Result> {
    const caller = await authenticateDevice(headers, find);
    if (!caller.ok) return caller;
    if (caller.device.status !== "active") {
        const message = "An admin has revoked this laptop.";
        return { ok: false, answer: refuse(403, "device_revoked", message) };
    }
    if (versionStanding(caller.consoleVersion, versions) === "too_old") {
        const message = "This version is too old to use the cloud. Download the new one.";
        return { ok: false, answer: refuse(403, "update_required", message) };
    }
    return caller;
}
