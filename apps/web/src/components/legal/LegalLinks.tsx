import Link from "next/link";
import { LEGAL_LINKS } from "@/lib/legal";

/** The legal pages, one link each. Small enough to sit at the foot of any page. */
export function LegalLinks({ className = "" }: { className?: string }) {
    return (
        <nav aria-label="Legal" className={className}>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {LEGAL_LINKS.map((link) => (
                    <li key={link.href}>
                        <Link href={link.href} className="underline-offset-4 hover:underline">
                            {link.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
