import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../actions";

/**
 * The frame around every signed-in page. A layout is not run again when moving between its
 * pages, so each page calls `requireAdmin` too.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
    const admin = await requireAdmin();

    return (
        <div className="mx-auto max-w-4xl p-4">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                <p className="font-display text-xl font-bold">
                    Lo<span className="text-gold">!</span> Quiz admin
                </p>
                <form action={signOut} className="flex items-center gap-3">
                    <span className="opacity-70">{admin.name}</span>
                    <button type="submit" className="rounded-lg bg-white/15 px-3 py-2">
                        Sign out
                    </button>
                </form>
            </header>
            <nav className="flex gap-4 pt-3">
                <Link href="/admin" className="underline">
                    Exercises
                </Link>
                <Link href="/admin/results" className="underline">
                    Results
                </Link>
                <Link href="/admin/devices" className="underline">
                    Devices
                </Link>
                <Link href="/admin/branding" className="underline">
                    Church
                </Link>
            </nav>
            <main className="py-6">{children}</main>
        </div>
    );
}
