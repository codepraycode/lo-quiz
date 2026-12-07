// Cloudflare's bot check (spec §6.3). Off unless both keys are set. Server code only.
import { z } from "zod";

const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileKeys(env: Record<string, string | undefined> = process.env) {
    const { TURNSTILE_SITE_KEY: site, TURNSTILE_SECRET_KEY: secret } = env;
    return site && secret ? { site, secret } : null;
}

/** Whether Cloudflare accepts what the visitor's browser produced. */
export async function passesTurnstile(
    secret: string,
    response: unknown,
    send: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<boolean> {
    const token = z.string().min(1).max(2048).safeParse(response);
    if (!token.success) return false;
    try {
        const reply = await send(VERIFY, {
            method: "POST",
            body: new URLSearchParams({ secret, response: token.data }),
            signal: AbortSignal.timeout(10_000),
        });
        return z.object({ success: z.literal(true) }).safeParse(await reply.json()).success;
    } catch (error) {
        // It is only switched on against spam, so when in doubt, refuse.
        console.error("The bot check couldn't be reached:", error);
        return false;
    }
}
