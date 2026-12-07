import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "../database.types";
import { COOKIE_OPTIONS, supabaseProject } from "./config";

/**
 * A client for server code, acting as whoever is signed in: row level security applies.
 * Make one for each request.
 */
export async function createClient() {
    const store = await cookies();
    const { url, key } = supabaseProject();

    return createServerClient<Database>(url, key, {
        cookieOptions: COOKIE_OPTIONS,
        cookies: {
            getAll: () => store.getAll(),
            setAll(list) {
                try {
                    for (const { name, value, options } of list) store.set(name, value, options);
                } catch {
                    // A page can't set cookies while rendering. `proxy.ts` renews them instead.
                }
            },
        },
    });
}
