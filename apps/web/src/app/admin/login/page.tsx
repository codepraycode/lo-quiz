import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · Lo! Quiz" };

export default async function LoginPage() {
    if (await getAdmin()) redirect("/admin");

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
            <h1 className="font-display text-3xl font-bold">
                Lo<span className="text-gold">!</span> Quiz admin
            </h1>
            <LoginForm />
        </main>
    );
}
