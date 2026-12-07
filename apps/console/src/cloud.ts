// Activating this laptop with the cloud (spec §5.1). Never used while a game is running.

import {
    activateResponseSchema,
    apiResponseSchema,
    checkEligibility,
    type DeviceProfile,
    normaliseActivationCode,
} from "@lo-quiz/shared";
import type { Settings } from "./store";

export type ActivationStatus = {
    activated: boolean;
    /** Why it didn't work, to show the host. */
    problems: string[];
    /** It works, but the laptop may struggle. */
    warnings: string[];
};

type Options = {
    settings: Settings;
    cloudUrl: string;
    /** Collected when asked, as free disk space changes. */
    profile: () => DeviceProfile;
    fetch?: (url: string, init: RequestInit) => Promise<Response>;
};

// A cloud function that has been asleep can take several seconds.
const TIMEOUT_MS = 15_000;

/** The credential travels with every request, so only a laptop's own test cloud may be http. */
function isSafe(url: URL): boolean {
    return url.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

export function createActivation({
    settings,
    cloudUrl,
    profile,
    fetch = globalThis.fetch,
}: Options) {
    let busy = false;

    const status = (problems: string[] = [], warnings: string[] = []): ActivationStatus => ({
        activated: Boolean(settings.get("deviceCredential")),
        problems,
        warnings,
    });

    async function send(code: string): Promise<ActivationStatus> {
        const url = new URL("/api/console/activate", cloudUrl);
        if (!isSafe(url)) return status(["The cloud address must start with https://."]);

        let device: DeviceProfile;
        try {
            device = profile();
        } catch (error) {
            console.error("Could not read this computer's details:", error);
            return status(["Couldn't read this computer's details, so it can't be activated."]);
        }
        const { eligible, reasons, warnings } = checkEligibility(device);
        if (!eligible) return status(reasons);

        let body: unknown;
        try {
            const response = await fetch(url.href, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code, deviceProfile: device }),
                redirect: "error",
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            body = await response.json();
        } catch (error) {
            console.error("Activation could not reach the cloud:", error);
            return status(["Couldn't reach the cloud. Check the internet connection."]);
        }

        const reply = apiResponseSchema(activateResponseSchema).safeParse(body);
        if (!reply.success) return status(["The cloud's answer wasn't understood."]);
        if (!reply.data.ok) {
            const { message, reasons: why } = reply.data;
            return status(why?.length ? why : [message]);
        }

        // The credential last: it is what says "activated".
        settings.set("cloudUrl", cloudUrl);
        settings.set("deviceId", reply.data.data.deviceId);
        settings.set("deviceCredential", reply.data.data.credential);
        return status([], warnings);
    }

    return {
        status: () => status(),
        /** Replaces any earlier activation, as after being revoked. */
        async activate(typed: string): Promise<ActivationStatus> {
            const code = normaliseActivationCode(typed);
            if (!code) return status(["A code is 8 letters and numbers."]);
            if (busy) return status(["Already activating. Wait a moment."]);
            busy = true;
            try {
                return await send(code);
            } finally {
                busy = false;
            }
        },
    };
}
export type Activation = ReturnType<typeof createActivation>;
