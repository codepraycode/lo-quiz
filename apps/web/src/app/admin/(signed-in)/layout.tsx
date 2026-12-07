import { button, EYEBROW_ON_STAGE, Wordmark } from "@lo-quiz/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logos } from "@/components/Logos";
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
        <div className="min-h-screen bg-wash">
            <header className="bg-dawn text-white shadow-card">
                <div className="mx-auto max-w-[110rem] px-3 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <Link href="/admin" className="flex items-center gap-3">
                            <Logos size="sm" />
                            <Wordmark className="text-xl" />
                            <span className={EYEBROW_ON_STAGE}>Admin</span>
                        </Link>
                        <form action={signOut} className="flex items-center gap-3">
                            <span className="hidden text-sm text-white/70 sm:inline">
                                {admin.name}
                            </span>
                            <button type="submit" className={button("gold", "sm")}>
                                Sign out
                            </button>
                        </form>
                    </div>
                    <AdminNav />
                </div>
            </header>
            <main className="mx-auto max-w-[110rem] px-3 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
                {children}
            </main>
        </div>
    );
}
