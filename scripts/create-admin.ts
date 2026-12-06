// bun run admin:create  — uses the project named in apps/web/.env.local.
import { join } from "node:path";
import { parseEnv } from "node:util";
import { createAdmin } from "./admin";

const file = Bun.file(join(import.meta.dir, "../apps/web/.env.local"));
if (!(await file.exists())) throw new Error("apps/web/.env.local is missing. Run: bun run setup");
const env = parseEnv(await file.text());
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = env.SUPABASE_SECRET_KEY;
if (!url || !secretKey) throw new Error("Fill in apps/web/.env.local first.");

/** Reads a line without showing it. */
async function askHidden(question: string): Promise<string> {
    process.stdout.write(question);
    Bun.spawnSync(["stty", "-echo"], { stdin: "inherit" });
    try {
        for await (const line of console) return line;
        return "";
    } finally {
        Bun.spawnSync(["stty", "echo"], { stdin: "inherit" });
        process.stdout.write("\n");
    }
}

console.log(`Creating an admin in ${url}`);
const email = prompt("Email:")?.trim();
const name = prompt("Name:")?.trim();
const password = await askHidden("Password (12 characters or more): ");
if (!email || !name || password.length < 12) throw new Error("Nothing created: check the input.");

await createAdmin({ url, secretKey }, { email, password, name });
console.log(`Admin ${email} created.`);
process.exit(0);
