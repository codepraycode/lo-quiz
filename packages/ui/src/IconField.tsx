import type { ReactNode } from "react";

/**
 * Puts a small picture inside the left edge of a text box. The box itself needs `pl-11` so its
 * text starts after the picture.
 */
export function IconField({
    icon,
    top = false,
    children,
}: {
    icon: ReactNode;
    /** Sit at the top, for a box with several lines. */
    top?: boolean;
    children: ReactNode;
}) {
    return (
        <div className="relative">
            <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-3.5 flex h-5 w-5 items-center justify-center text-goldink ${
                    top ? "top-3.5" : "top-1/2 -translate-y-1/2"
                }`}
            >
                {icon}
            </span>
            {children}
        </div>
    );
}
