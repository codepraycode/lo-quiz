import { button, Wordmark } from "@lo-quiz/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../actions";
import { AdminNav } from "./AdminNav";

/**
 * The frame around every signed-in page. A layout is not run again when moving between its
 * pages, so each page calls `requireAdmin` too.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
    const admin = await requireAdmin();

    return (
        <div className="min-h-screen bg-aurora bg-fixed">
            <header className="border-b border-white/[0.08] bg-night/70 backdrop-blur">
                <div className="mx-auto max-w-5xl px-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <Link href="/admin" className="flex items-baseline gap-2">
                            <Wordmark className="text-xl" />
                            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                                Admin
                            </span>
                        </Link>
                        <form action={signOut} className="flex items-center gap-3">
                            <span className="hidden text-sm text-mist sm:inline">{admin.name}</span>
                            <button type="submit" className={button("soft", "sm")}>
                                Sign out
                            </button>
                        </form>
                    </div>
                    <AdminNav />
                </div>
            </header>
            <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
        </div>
    );
}
