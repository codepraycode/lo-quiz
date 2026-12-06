import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
    title: "Lo! Quiz",
    description: "A live group quiz for Sunday School.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body className="bg-night text-white">{children}</body>
        </html>
    );
}
