// The small pieces the legal pages are written with, so the wording stays easy to read and edit.
import Link from "next/link";
import type { ReactNode } from "react";

export const P = ({ children }: { children: ReactNode }) => (
    <p className="leading-7 text-ink/90">{children}</p>
);

export const Ul = ({ children }: { children: ReactNode }) => (
    <ul className="list-disc space-y-2 pl-6 leading-7 text-ink/90 marker:text-goldink">
        {children}
    </ul>
);

export const Ol = ({ children }: { children: ReactNode }) => (
    <ol className="list-decimal space-y-2 pl-6 leading-7 text-ink/90 marker:font-bold marker:text-goldink">
        {children}
    </ol>
);

export const H3 = ({ children }: { children: ReactNode }) => (
    <h3 className="pt-2 font-display text-lg font-bold">{children}</h3>
);

/** A boxed aside: the thing to notice. */
export const Note = ({ children }: { children: ReactNode }) => (
    <div className="space-y-2 rounded-2xl border border-gold/40 bg-gold/10 p-4 leading-7 text-ink/90">
        {children}
    </div>
);

/** Inside the site, a link; outside it, one that opens a new tab. */
export function A({ href, children }: { href: string; children: ReactNode }) {
    const style = "font-semibold text-royal underline underline-offset-4 hover:text-royal-bright";
    return href.startsWith("/") ? (
        <Link href={href} className={style}>
            {children}
        </Link>
    ) : (
        <a href={href} className={style} target="_blank" rel="noopener noreferrer">
            {children}
        </a>
    );
}

type TableProps = { head: string[]; rows: { key: string; cells: ReactNode[] }[] };

/** Scrolls sideways on a narrow screen instead of squeezing the words. */
export function Table({ head, rows }: TableProps) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-ink/10">
            <table className="w-full min-w-[40rem] border-collapse text-left text-[0.95rem] leading-6">
                <thead className="bg-sand">
                    <tr>
                        {head.map((title) => (
                            <th key={title} scope="col" className="px-4 py-3 font-bold">
                                {title}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.key} className="border-t border-ink/10 align-top">
                            {row.cells.map((cell, index) => (
                                <td
                                    // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its column.
                                    key={index}
                                    className={`px-4 py-3 ${index === 0 ? "font-semibold" : ""}`}
                                >
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
