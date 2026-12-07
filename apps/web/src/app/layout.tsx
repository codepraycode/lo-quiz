import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@lo-quiz/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
    title: "Lo! Quiz",
    description:
        "A live group quiz for the RCCG YAYA Sunday School. Join with a game PIN, answer on your phone and watch your group climb the standings.",
};

export const viewport: Viewport = { themeColor: "#2F1FA0", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-paper font-body text-ink antialiased">{children}</body>
        </html>
    );
}
