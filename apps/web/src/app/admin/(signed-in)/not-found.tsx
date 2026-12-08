import type { Metadata } from "next";
import { AdminNotFound } from "@/components/NotFound";

export const metadata: Metadata = { title: "Page not found" };

/** Shown when a signed-in page calls `notFound()`, such as an exercise that no longer exists. */
export default function NotFound() {
    return <AdminNotFound />;
}
