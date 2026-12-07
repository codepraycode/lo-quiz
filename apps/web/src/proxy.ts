import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { LOGIN_PATH, needsSignIn } from "./lib/access";
import { COOKIE_OPTIONS, supabaseProject } from "./lib/supabase/config";

/** Renews the session cookie, and sends visitors without a session to sign in. */
export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request });
    const { url, key } = supabaseProject();

    const supabase = createServerClient(url, key, {
        cookieOptions: COOKIE_OPTIONS,
        cookies: {
            getAll: () => request.cookies.getAll(),
            setAll(list, headers) {
                for (const { name, value } of list) request.cookies.set(name, value);
                response = NextResponse.next({ request });
                for (const { name, value, options } of list) {
                    response.cookies.set(name, value, options);
                }
                // Stops a shared cache handing one person's session to another.
                for (const [name, value] of Object.entries(headers)) {
                    response.headers.set(name, value);
                }
            },
        },
    });

    const { data } = await supabase.auth.getClaims();
    if (!data?.claims && needsSignIn(request.nextUrl.pathname)) {
        const redirect = NextResponse.redirect(new URL(LOGIN_PATH, request.url));
        for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
        return redirect;
    }
    return response;
}

export const config = { matcher: ["/admin/:path*"] };
