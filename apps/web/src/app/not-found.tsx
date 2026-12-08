import type { Metadata } from "next";
import { SiteNotFound } from "@/components/NotFound";

// Next answers with status 404 and asks search engines to skip it.
export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
    return <SiteNotFound />;
}
