// The rules of who gets into the admin dashboard (spec §6.2).
import { z } from "zod";

export const LOGIN_PATH = "/admin/login";

/** Whether a visitor without a session should be sent to sign in. */
export function needsSignIn(pathname: string): boolean {
    const admin = pathname === "/admin" || pathname.startsWith("/admin/");
    return admin && pathname !== LOGIN_PATH;
}

const credentialsSchema = z.object({
    email: z.string().trim().pipe(z.email().max(254)),
    password: z.string().min(1).max(200),
});

/** The little of Supabase that signing in needs, so it can be tested without it. */
export type SignInSteps = {
    /** The user's id, or null if the email and password don't match. */
    signIn: (credentials: { email: string; password: string }) => Promise<string | null>;
    isAdmin: (userId: string) => Promise<boolean>;
    signOut: () => Promise<void>;
};

/** Returns what to tell the person, or null if they are now signed in as an admin. */
export async function signInAdmin(input: unknown, steps: SignInSteps): Promise<string | null> {
    const parsed = credentialsSchema.safeParse(input);
    if (!parsed.success) return "Enter your email and password.";

    const userId = await steps.signIn(parsed.data);
    if (userId === null) return "Wrong email or password.";

    if (await steps.isAdmin(userId)) return null;
    // A real account without an admin profile gets no session.
    await steps.signOut();
    return "This account isn't an admin. Ask the project lead.";
}
