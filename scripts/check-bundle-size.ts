// Fails the build if the player screen's first load passes the budget (spec §4.4).
import { join } from "node:path";

const BUDGET = 150 * 1024;
const dist = join(import.meta.dir, "../apps/play/dist");

type Chunk = { file: string; css?: string[]; imports?: string[]; isEntry?: boolean };
const manifest: Record<string, Chunk> = await Bun.file(join(dist, ".vite/manifest.json")).json();

// Everything the entry imports statically. Lazy chunks (TV, host) are not first load.
const files = new Set<string>(["index.html"]);
function visit(key: string) {
    const chunk = manifest[key];
    if (!chunk || files.has(chunk.file)) return;
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
    for (const imported of chunk.imports ?? []) visit(imported);
}
for (const [key, chunk] of Object.entries(manifest)) if (chunk.isEntry) visit(key);

let total = 0;
for (const file of files) {
    total += Bun.gzipSync(await Bun.file(join(dist, file)).bytes()).length;
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
console.log(`Player first load: ${kb(total)} gzipped (budget ${kb(BUDGET)})`);
if (total > BUDGET) process.exit(1);
