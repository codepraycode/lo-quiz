import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@lo-quiz/ui/fonts";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, shareCard, siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
    // Link previews and search results need whole web addresses, so every address in the tags
    // is built from this one.
    metadataBase: siteUrl(),
    applicationName: SITE_NAME,
    title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
    description: SITE_DESCRIPTION,
    ...shareCard(),
};

export const viewport: Viewport = { themeColor: "#2F1FA0", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-paper font-body text-ink antialiased">{children}</body>
        </html>
    );
}
