"use server";

import { redirect } from "next/navigation";
import { LOGIN_PATH, signInAdmin } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { problem: string | null; email: string };

export async function signIn(_previous: SignInState, form: FormData): Promise<SignInState> {
    const supabase = await createClient();
    const email = String(form.get("email") ?? "");

    const problem = await signInAdmin(
        { email, password: form.get("password") },
        {
            async signIn(credentials) {
                const { data, error } = await supabase.auth.signInWithPassword(credentials);
                return error ? null : data.user.id;
            },
            async isAdmin(userId) {
                const { data } = await supabase
                    .from("admin_profile")
                    .select("user_id")
                    .eq("user_id", userId)
                    .maybeSingle();
                return data !== null;
            },
            async signOut() {
                await supabase.auth.signOut();
            },
        },
    );

    // The password is never sent back to the page.
    if (problem) return { problem, email };
    redirect("/admin");
}

export async function signOut() {
    const supabase = await createClient();
    // This browser only, so signing out on a phone leaves the laptop signed in.
    await supabase.auth.signOut({ scope: "local" });
    redirect(LOGIN_PATH);
}
