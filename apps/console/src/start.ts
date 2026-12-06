import { mkdirSync } from "node:fs";
import { join as joinPath } from "node:path";
import { loadConfig } from "./config";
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

export function start(options: { assets?: Assets; version?: string; open?: boolean } = {}) {
    const { port, dataDir } = loadConfig();
    const exercisesDir = joinPath(dataDir, "exercises");
    mkdirSync(exercisesDir, { recursive: true });

    // In development the screens come from Vite, not from this program.
    const screensPort = options.assets ? port : 5173;
    const join = () => {
        const address = lanAddress();
        return { url: address ? `http://${address}:${screensPort}` : null, wifiName: "" };
    };
    const { http } = createConsoleServer({ assets: options.assets, join });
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
        console.log(`Lo! Quiz ${options.version ?? "dev"} is running at ${url}`);
        console.log(`Put exercise files in ${exercisesDir}`);
        console.log("Keep this window open.");
        if (options.open) openBrowser(`${url}/host`);
    });
}
