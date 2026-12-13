"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
    { href: "/admin", label: "Exercises" },
    { href: "/admin/results", label: "Results" },
    { href: "/admin/devices", label: "Devices" },
    { href: "/admin/branding", label: "Church" },
    { href: "/admin/download", label: "Download" },
] as const;

/** The pages of the admin area. The one you are on is marked. */
export function AdminNav() {
    const path = usePathname();
    // Exercises own the home page and everything under /admin/exercises.
    const here = (href: string) =>
        href === "/admin"
            ? path === "/admin" || path.startsWith("/admin/exercises")
            : path.startsWith(href);

    return (
        <nav aria-label="Admin" className="-mb-px flex gap-1 overflow-x-auto">
            {LINKS.map(({ href, label }) => (
                <Link
                    key={href}
                    href={href}
                    aria-current={here(href) ? "page" : undefined}
                    className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
                        here(href)
                            ? "border-gold text-white"
                            : "border-transparent text-white/70 hover:text-white"
                    }`}
                >
                    {label}
                </Link>
            ))}
        </nav>
    );
}
