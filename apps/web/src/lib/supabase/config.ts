import type { CookieOptionsWithName } from "@supabase/ssr";

export function supabaseProject() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Supabase is not set up. See apps/web/.env.example.");
    return { url, key };
}

// Only the server talks to Supabase, so page scripts never need the session cookie.
export const COOKIE_OPTIONS: CookieOptionsWithName = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
};
