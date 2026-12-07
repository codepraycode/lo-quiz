// Server code only: this client ignores row level security. For the laptop API and public
// routes, which check requests themselves (spec §6.2). Never import it from a client
// component. The key has no NEXT_PUBLIC_ prefix, so Next.js won't put it in a browser.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";
import { supabaseProject } from "./config";

export function createServiceClient() {
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set. See apps/web/.env.example.");
    return createClient<Database>(supabaseProject().url, secret, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}
