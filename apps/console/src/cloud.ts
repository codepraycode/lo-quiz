// The laptop's side of the cloud: activating (spec §5.1), the status check (§5.2) and
// reading from and sending to it (§5.3, §5.4).
// Nothing here is called while a game is running, and nothing here can stop one.

import {
    activateResponseSchema,
    apiResponseSchema,
    type CloudReply,
    CONSOLE_HEADERS,
    checkEligibility,
    type DeviceProfile,
    normaliseActivationCode,
    statusResponseSchema,
    versionStanding,
} from "@lo-quiz/shared";
import { z } from "zod";
import type { Settings } from "./store";

export type CloudState = Omit<Extract<CloudReply, { ok: true }>, "ok">;

/** How long a laptop may go without reaching the cloud (spec §5.2). */
export const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;
export const RELEASES_URL = "https://github.com/codepraycode/lo-quiz/releases/latest";

// A cloud function that has been asleep can take several seconds.
const TIMEOUT_MS = 15_000;

const PROBLEMS = {
    unconfirmed: "The cloud hasn't confirmed this laptop yet. Connect to the internet and check.",
    revoked: "An admin has revoked this laptop. It can no longer be used for quizzes.",
    refused: "The cloud doesn't recognise this laptop. Activate it with a new code.",
    tooOld: "This version is too old to use the cloud. Download the new one.",
    stale: "The cloud hasn't confirmed this laptop for 7 days. Connect to the internet and check.",
    unreachable: "Couldn't reach the cloud. Check the internet connection.",
    unreadable: "The cloud's answer wasn't understood.",
    notActivated: "Activate this laptop first.",
};

/** What is remembered of the last answer. */
const lastCheckSchema = z.object({
    /** When the cloud last answered about this laptop, by the laptop's clock. */
    at: z.number(),
    status: z.enum(["active", "revoked", "refused"]),
    latestVersion: z.string(),
    minimumVersion: z.string(),
});
type LastCheck = z.infer<typeof lastCheckSchema>;

/** What the dashboard may be told, from what is remembered. */
export function standingOf(
    { activated, last }: { activated: boolean; last: LastCheck | null },
    { version, now }: { version: string; now: number },
): CloudState {
    const standing = last
        ? versionStanding(version, { latest: last.latestVersion, minimum: last.minimumVersion })
        : "current";

    let problem: string | null = null;
    if (!activated) problem = null;
    else if (!last) problem = PROBLEMS.unconfirmed;
    else if (last.status !== "active") problem = PROBLEMS[last.status];
    else if (standing === "too_old") problem = PROBLEMS.tooOld;
    else if (now - last.at > OFFLINE_GRACE_MS) problem = PROBLEMS.stale;

    return {
        activated,
        usable: activated && problem === null,
        revoked: activated && last?.status === "revoked",
        problems: problem ? [problem] : [],
        warnings: [],
        updateUrl: activated && standing !== "current" ? RELEASES_URL : null,
    };
}

type Options = {
    settings: Settings;
    cloudUrl: string;
    /** This program's version. */
    version: string;
    /** Collected when asked, as free disk space changes. */
    profile: () => DeviceProfile;
    fingerprint: () => string;
    fetch?: (url: string, init: RequestInit) => Promise<Response>;
    now?: () => number;
};

/** The credential travels with every request, so only a laptop's own test cloud may be http. */
export function isSafe(url: URL): boolean {
    return url.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

export function createCloud({
    settings,
    cloudUrl,
    version,
    profile,
    fingerprint,
    fetch = globalThis.fetch,
    now = Date.now,
}: Options) {
    let activating = false;
    let checking: { secret: string; done: Promise<string | null> } | null = null;

    // A credential is only ever sent to the cloud that issued it.
    const credential = () =>
        settings.get("cloudUrl") === cloudUrl ? settings.get("deviceCredential") || null : null;

    function lastCheck(): LastCheck | null {
        try {
            return lastCheckSchema.parse(JSON.parse(settings.get("lastCheck") || "null"));
        } catch {
            return null;
        }
    }
    const remember = (check: LastCheck | null) =>
        settings.set("lastCheck", check ? JSON.stringify(check) : "");

    function state(problems: string[] = [], warnings: string[] = []): CloudState {
        const standing = standingOf(
            { activated: credential() !== null, last: lastCheck() },
            { version, now: now() },
        );
        return {
            ...standing,
            // Why the try just now failed comes first.
            problems: [...new Set([...problems, ...standing.problems])],
            warnings,
        };
    }

    async function request(path: string, init: RequestInit): Promise<unknown> {
        const response = await fetch(new URL(path, cloudUrl).href, {
            ...init,
            redirect: "error",
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        return response.json();
    }

    const deviceHeaders = (secret: string) => ({
        Authorization: `Bearer ${secret}`,
        [CONSOLE_HEADERS.fingerprint]: fingerprint(),
        [CONSOLE_HEADERS.version]: version,
    });

    /** Asks the cloud about this laptop. Returns why it couldn't, or null. */
    async function ask(secret: string): Promise<string | null> {
        let body: unknown;
        try {
            body = await request("/api/console/status", { headers: deviceHeaders(secret) });
        } catch (error) {
            console.error("The status check could not reach the cloud:", error);
            return PROBLEMS.unreachable;
        }

        // Activated again while this was on its way: the answer is about the old credential.
        if (credential() !== secret) return null;

        const reply = apiResponseSchema(statusResponseSchema).safeParse(body);
        if (!reply.success) return PROBLEMS.unreadable;
        if (reply.data.ok) {
            const { status, latestVersion, minimumVersion } = reply.data.data;
            remember({ at: now(), status, latestVersion, minimumVersion });
            return null;
        }
        const { code, message } = reply.data;
        if (code !== "unauthorized" && code !== "device_mismatch") return message;
        const before = lastCheck();
        remember({
            at: before?.at ?? now(),
            status: "refused",
            latestVersion: before?.latestVersion ?? version,
            minimumVersion: before?.minimumVersion ?? version,
        });
        return null;
    }

    /** A second caller with the same credential waits for the first. */
    function runCheck(): Promise<string | null> {
        const secret = credential();
        if (!secret || !isSafe(new URL(cloudUrl))) return Promise.resolve(null);
        if (checking?.secret === secret) return checking.done;
        const done = ask(secret).finally(() => {
            if (checking?.secret === secret) checking = null;
        });
        checking = { secret, done };
        return done;
    }

    /** Reads from the cloud, after checking this laptop still may (spec §5.2). */
    async function read<Data>(
        path: string,
        schema: z.ZodType<Data>,
    ): Promise<{ ok: true; data: Data } | { ok: false; problem: string }> {
        const refused = (problem: string) => ({ ok: false as const, problem });

        const failed = await runCheck();
        const now = state(failed ? [failed] : []);
        const secret = credential();
        if (!secret || !now.usable) {
            return refused(now.problems.join(" ") || PROBLEMS.notActivated);
        }

        let body: unknown;
        try {
            body = await request(path, { headers: deviceHeaders(secret) });
        } catch (error) {
            console.error("Could not reach the cloud:", error);
            return refused(PROBLEMS.unreachable);
        }
        const reply = apiResponseSchema(z.unknown()).safeParse(body);
        if (!reply.success) return refused(PROBLEMS.unreadable);
        if (!reply.data.ok) return refused(reply.data.message);
        const data = schema.safeParse(reply.data.data);
        return data.success ? { ok: true, data: data.data } : refused(PROBLEMS.unreadable);
    }

    /**
     * Sends to the cloud. Needs only a credential: a laptop that is out of date or unconfirmed
     * must still be able to hand over its results, and the cloud decides whether to take them.
     */
    async function post(
        path: string,
        json: string,
    ): Promise<{ ok: true; data: unknown } | { ok: false; code: string | null; problem: string }> {
        const failed = (problem: string) => ({ ok: false as const, code: null, problem });
        const secret = credential();
        if (!secret || !isSafe(new URL(cloudUrl))) return failed(PROBLEMS.notActivated);

        let body: unknown;
        try {
            body = await request(path, {
                method: "POST",
                headers: { ...deviceHeaders(secret), "Content-Type": "application/json" },
                body: json,
            });
        } catch (error) {
            console.error("Could not reach the cloud:", error);
            return failed(PROBLEMS.unreachable);
        }
        const reply = apiResponseSchema(z.unknown()).safeParse(body);
        if (!reply.success) return failed(PROBLEMS.unreadable);
        if (reply.data.ok) return { ok: true, data: reply.data.data };
        // So the dashboard learns of it too.
        if (reply.data.code === "device_revoked") await runCheck();
        return { ok: false, code: reply.data.code, problem: reply.data.message };
    }

    async function register(code: string): Promise<CloudState> {
        if (!isSafe(new URL(cloudUrl))) {
            return state(["The cloud address must start with https://."]);
        }

        let device: DeviceProfile;
        try {
            device = profile();
        } catch (error) {
            console.error("Could not read this computer's details:", error);
            return state(["Couldn't read this computer's details, so it can't be activated."]);
        }
        const { eligible, reasons, warnings } = checkEligibility(device);
        if (!eligible) return state(reasons);

        let body: unknown;
        try {
            body = await request("/api/console/activate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code, deviceProfile: device }),
            });
        } catch (error) {
            console.error("Activation could not reach the cloud:", error);
            return state([PROBLEMS.unreachable]);
        }

        const reply = apiResponseSchema(activateResponseSchema).safeParse(body);
        if (!reply.success) return state([PROBLEMS.unreadable]);
        if (!reply.data.ok) {
            const { message, reasons: why } = reply.data;
            return state(why?.length ? why : [message]);
        }

        // Nothing learnt about an earlier credential applies to this one.
        remember(null);
        settings.set("cloudUrl", cloudUrl);
        settings.set("deviceId", reply.data.data.deviceId);
        settings.set("deviceCredential", reply.data.data.credential);
        await runCheck();
        return state([], warnings);
    }

    return {
        read,
        post,
        deviceId: () => (credential() ? settings.get("deviceId") : null),
        /** What is known, after any check already under way. */
        async status(): Promise<CloudState> {
            await checking?.done;
            return state();
        },
        async check(): Promise<CloudState> {
            const problem = await runCheck();
            return state(problem ? [problem] : []);
        },
        /** Replaces any earlier activation. A revoked laptop is refused by the cloud. */
        async activate(typed: string): Promise<CloudState> {
            const code = normaliseActivationCode(typed);
            if (!code) return state(["A code is 8 letters and numbers."]);
            if (activating) return state(["Already activating. Wait a moment."]);
            activating = true;
            try {
                return await register(code);
            } finally {
                activating = false;
            }
        },
    };
}
export type Cloud = ReturnType<typeof createCloud>;
