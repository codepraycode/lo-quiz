import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@lo-quiz/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
    title: "Lo! Quiz",
    description:
        "A live group quiz for the RCCG YAYA Sunday School. Join with a game PIN, answer on your phone and watch your group climb the standings.",
};

export const viewport: Viewport = { themeColor: "#100D1F", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-night font-body text-white antialiased">
                {children}
            </body>
        </html>
    );
}
