import { useId } from "react";
import type { System } from "@/lib/console-downloads";

// The classic rainbow apple's stripes, top to bottom.
const APPLE_STRIPES = ["#61BB46", "#FDB827", "#F5821F", "#E03A3E", "#963D97", "#009DDC"];

/** The mark of an operating system, in colour. Decorative: name it in words. */
export function OsLogo({ system, className }: { system: System | null; className?: string }) {
    // Two marks of a kind on one page must not share a gradient's name.
    const stripes = useId();
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
            {system === null && (
                // A computer we have no mark for.
                <path
                    fill="#6B6A85"
                    d="M5 4h14a1.500 1.500 0 011.500 1.500V15h-17V5.500A1.500 1.500 0 015 4zM2 16.500h20v1a2 2 0 01-2 2H4a2 2 0 01-2-2z"
                />
            )}
            {system === "windows" && (
                <path
                    fill="#0078D4"
                    d="M2 2h9.5v9.5H2zM12.5 2H22v9.5h-9.5zM2 12.5h9.5V22H2zM12.5 12.5H22V22h-9.5z"
                />
            )}
            {system === "mac" && (
                <>
                    <linearGradient id={stripes} x1="0" y1="0" x2="0" y2="1">
                        {APPLE_STRIPES.flatMap((colour, index) =>
                            [index, index + 1].map((edge) => (
                                <stop
                                    key={`${colour} ${edge}`}
                                    offset={edge / APPLE_STRIPES.length}
                                    stopColor={colour}
                                />
                            )),
                        )}
                    </linearGradient>
                    <path
                        fill={`url(#${stripes})`}
                        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
                    />
                </>
            )}
            {system === "linux" && (
                // A penguin: black body, white belly and eyes, orange beak and feet.
                <>
                    <path
                        fill="#1F1F1F"
                        d="M12 1c-3 0-4.5 2.2-4.5 5v3C6 11.5 4 14 4 17c0 2.5 2 4 4 4h8c2 0 4-1.5 4-4 0-3-2-5.5-3.5-8V6c0-2.8-1.5-5-4.5-5z"
                    />
                    <ellipse cx="12" cy="15.5" rx="4.2" ry="5" fill="#FFFFFF" />
                    <ellipse cx="10.2" cy="6" rx="1.1" ry="1.4" fill="#FFFFFF" />
                    <ellipse cx="13.8" cy="6" rx="1.1" ry="1.4" fill="#FFFFFF" />
                    <circle cx="10.4" cy="6.3" r=".6" fill="#1F1F1F" />
                    <circle cx="13.6" cy="6.3" r=".6" fill="#1F1F1F" />
                    <path
                        fill="#F5A623"
                        d="M12 7.6l2.5 1.5-2.5 1.7-2.5-1.7zM7.5 19l3 2.5-2 1.5-5-1.2.5-1.8zm9 0l-3 2.5 2 1.5 5-1.2-.5-1.8z"
                    />
                </>
            )}
        </svg>
    );
}
