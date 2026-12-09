import type { MetadataRoute } from "next";
import { PUBLIC_PAGES } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
    return PUBLIC_PAGES.map((path) => ({ url: new URL(path, siteUrl()).href }));
}
