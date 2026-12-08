"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Goes to the page before this one. A page opened straight from a link has nothing before it,
 * so then it goes to `fallback` instead of doing nothing.
 */
export function BackButton({
    fallback,
    className,
    children,
}: {
    fallback: string;
    className?: string;
    children: ReactNode;
}) {
    const router = useRouter();
    return (
        <button
            type="button"
            className={className}
            onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
        >
            {children}
        </button>
    );
}
