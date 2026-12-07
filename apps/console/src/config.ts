import { homedir, platform } from "node:os";
import { join } from "node:path";
import { z } from "zod";

/** The OS app-data folder (spec §7.2), so replacing the program keeps the activation. */
export function defaultDataDir(os = platform(), home = homedir(), env = process.env): string {
    if (os === "win32") return join(env.APPDATA ?? join(home, "AppData", "Roaming"), "LoQuiz");
    if (os === "darwin") return join(home, "Library", "Application Support", "LoQuiz");
    return join(home, ".local", "share", "lo-quiz");
}

const envSchema = z.object({
    LOQUIZ_CLOUD_URL: z.url().optional(),
    LOQUIZ_PORT: z.coerce.number().int().min(1).max(65535).default(4747),
    LOQUIZ_DATA_DIR: z.string().min(1).optional(),
});

/** `releaseCloudUrl` is built into releases. The environment variable still wins. */
export function loadConfig(
    env: Record<string, string | undefined> = process.env,
    releaseCloudUrl = "http://localhost:3000",
) {
    const parsed = envSchema.parse(env);
    return {
        cloudUrl: parsed.LOQUIZ_CLOUD_URL ?? releaseCloudUrl,
        port: parsed.LOQUIZ_PORT,
        dataDir: parsed.LOQUIZ_DATA_DIR ?? defaultDataDir(),
    };
}
