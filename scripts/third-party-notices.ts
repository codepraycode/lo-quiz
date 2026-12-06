// Writes the licences of every library that ships inside the console executable.
//   bun scripts/third-party-notices.ts <output file>
import { existsSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { Glob } from "bun";

const root = join(import.meta.dir, "..");
const out = process.argv[2];
if (!out) throw new Error("Usage: third-party-notices.ts <output file>");

type Manifest = {
    name: string;
    version: string;
    license?: string;
    dependencies?: Record<string, string>;
};

/** Finds an installed package the way Node does: nearest node_modules upwards. */
function locate(name: string, from: string): string | null {
    for (let dir = from; ; dir = dirname(dir)) {
        const candidate = join(dir, "node_modules", name);
        if (existsSync(join(candidate, "package.json"))) return realpathSync(candidate);
        if (dir === dirname(dir)) return null;
    }
}

const seen = new Map<string, string>();

async function visit(folder: string) {
    const manifest: Manifest = await Bun.file(join(folder, "package.json")).json();
    for (const name of Object.keys(manifest.dependencies ?? {})) {
        const found = locate(name, folder);
        if (!found) throw new Error(`Cannot find ${name}, needed by ${manifest.name}`);
        const dependency: Manifest = await Bun.file(join(found, "package.json")).json();
        const id = `${dependency.name}@${dependency.version}`;
        if (seen.has(id) || dependency.name.startsWith("@lo-quiz/")) {
            if (dependency.name.startsWith("@lo-quiz/")) await visit(found);
            continue;
        }

        const files = [...new Glob("{LICENSE,LICENCE,COPYING,NOTICE}*").scanSync({ cwd: found })];
        const texts = await Promise.all(files.sort().map((f) => Bun.file(join(found, f)).text()));
        seen.set(id, `${id} (${dependency.license ?? "see below"})\n\n${texts.join("\n").trim()}`);
        await visit(found);
    }
}

for (const app of ["apps/console", "apps/play"]) await visit(join(root, app));

const intro = `Lo! Quiz includes the software below.

It is built with and contains the Bun runtime (MIT), which statically links other
libraries, including JavaScriptCore (LGPL-2). Details and source:
https://bun.sh/docs/project/licensing`;

const entries = [...seen.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, text]) => text);
await Bun.write(out, `${[intro, ...entries].join(`\n\n${"-".repeat(72)}\n\n`)}\n`);
console.log(`${seen.size} libraries listed in ${out}`);
