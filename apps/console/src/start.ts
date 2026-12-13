import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createCloud } from "./cloud";
import { loadConfig } from "./config";
import { openDatabase } from "./database";
import { collectDeviceProfile, fingerprint } from "./device-profile";
import { createGame } from "./game";
import { createInternetSignal } from "./internet";
import { lanAddress } from "./join-address";
import { choosePort, PORT_TRIES } from "./port";
import { createPreflight } from "./preflight";
import { type Assets, createConsoleServer } from "./server";
import { createTunnel, findCloudflared } from "./tunnel";
import { readWifiName } from "./wifi";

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

export async function start(options: Options = {}) {
    const { port: wantedPort, dataDir, cloudUrl } = loadConfig(process.env, options.cloudUrl);
    const exercisesDir = join(dataDir, "exercises");
    mkdirSync(exercisesDir, { recursive: true });

    // In development the screens' dev server expects the console on the port asked for.
    let port = wantedPort;
    if (options.assets) {
        const chosen = await choosePort(wantedPort);
        if (!chosen.ok) {
            console.error(
                chosen.reason === "lo_quiz_running"
                    ? "Lo! Quiz is already running on this laptop. Close it before starting another copy."
                    : `Ports ${wantedPort} to ${wantedPort + PORT_TRIES} are all in use. Close other programs and try again.`,
            );
            process.exit(1);
        }
        port = chosen.port;
    }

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
    const tunnel = createTunnel({ command: findCloudflared(), port });
    // The public address must not outlive the program.
    process.on("exit", tunnel.stop);
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
        process.on(signal, () => process.exit(0));
    }
    const { http } = createConsoleServer({
        tunnel,
        // A moment, so the dashboard gets its answer first. The exit handler stops the tunnel.
        quit: () => void setTimeout(() => process.exit(0), 300),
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
        preflight: createPreflight({ dataDir, wantedPort, port }),
        version,
        wifiName: () => readWifiName(),
        internet: createInternetSignal({
            cloudUrl,
            allowed: () => !["question_ready", "question_open"].includes(game.state().phase),
        }),
        siteHost: new URL(cloudUrl).host,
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

        if (port !== wantedPort) {
            console.warn(`Port ${wantedPort} is in use by another program, so using ${port}.`);
        }
        console.log(`Lo! Quiz ${options.version ?? "dev"} is running at ${url}`);
        console.log(`Put exercise files in ${exercisesDir}`);
        console.log("Keep this window open.");
        if (options.open) openBrowser(`${url}/host`);
    });
}
