import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createCloud } from "./cloud";
import { loadConfig } from "./config";
import { openDatabase } from "./database";
import { collectDeviceProfile, fingerprint } from "./device-profile";
import { createGame } from "./game";
import { lanAddress } from "./join-address";
import { type Assets, createConsoleServer } from "./server";

function openBrowser(url: string) {
    const command =
        process.platform === "win32"
            ? ["cmd", "/c", "start", "", url]
            : [process.platform === "darwin" ? "open" : "xdg-open", url];
    try {
        Bun.spawn(command, { stdout: "ignore", stderr: "ignore" });
    } catch {
        // No browser opener on this machine: the address is printed above.
    }
}

type Options = { assets?: Assets; version?: string; cloudUrl?: string; open?: boolean };

export function start(options: Options = {}) {
    const { port, dataDir, cloudUrl } = loadConfig(process.env, options.cloudUrl);
    const exercisesDir = join(dataDir, "exercises");
    mkdirSync(exercisesDir, { recursive: true });

    // In development the screens come from Vite, not from this program.
    const screensPort = options.assets ? port : 5173;
    const joinUrl = () => {
        const address = lanAddress();
        return address ? `http://${address}:${screensPort}` : null;
    };
    const database = openDatabase(join(dataDir, "lo-quiz.sqlite"));
    if (database.setAside) {
        console.warn(`The saved data was damaged. It is kept at ${database.setAside}`);
    }
    const game = createGame({ log: database.log });
    const version = options.version ?? "0.0.0-dev";
    const cloud = createCloud({
        settings: database.settings,
        cloudUrl,
        version,
        profile: () => collectDeviceProfile({ dataDir, consoleVersion: version }),
        fingerprint,
    });
    const { http } = createConsoleServer({
        assets: options.assets,
        game,
        joinUrl,
        settings: database.settings,
        exercisesDir,
        cloud,
        downloadsDir: join(dataDir, "downloads"),
        submissions: database.submissions,
        oldGames: database.oldGames,
        resultsDir: join(dataDir, "results"),
        version,
    });
    const url = `http://localhost:${port}`;

    http.once("error", (error: NodeJS.ErrnoException) => {
        console.error(
            error.code === "EADDRINUSE"
                ? `Port ${port} is already in use. Is Lo! Quiz already running?`
                : error.message,
        );
        process.exit(1);
    });
    // 0.0.0.0 so phones on the same Wi-Fi can reach the laptop.
    http.listen(port, "0.0.0.0", () => {
        // Only once the port is ours: a second copy must not touch a running game.
        const problem = game.restore();
        if (problem) {
            console.warn(`The saved game could not be read, so it was set aside: ${problem}`);
        }
        const { phase } = game.state();
        if (phase === "paused") console.log("A game was recovered. Resume it from the dashboard.");
        // At start, but never with a game under way. Nothing waits for it.
        if (phase === "idle") {
            cloud.check().catch((error) => console.error("The status check failed:", error));
        }

        console.log(`Lo! Quiz ${options.version ?? "dev"} is running at ${url}`);
        console.log(`Put exercise files in ${exercisesDir}`);
        console.log("Keep this window open.");
        if (options.open) openBrowser(`${url}/host`);
    });
}
