// Screens never see a path on the laptop, and can't ask for a file by name: the exercise files
// beside the images hold the correct answers. Each image gets a random address instead.

import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { isWebLink } from "./exercises";

export function createImageLinks() {
    const urls = new Map<string, string>();
    const paths = new Map<string, string>();

    return {
        urlFor(path: string | null): string | null {
            if (path === null || isWebLink(path)) return path;
            let url = urls.get(path);
            if (!url) {
                url = `/files/${randomUUID()}${extname(path).toLowerCase()}`;
                urls.set(path, url);
                paths.set(url, path);
            }
            return url;
        },
        pathFor: (url: string) => paths.get(url),
    };
}
export type ImageLinks = ReturnType<typeof createImageLinks>;
