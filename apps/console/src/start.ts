import { loadConfig } from "./config";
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
    const { port } = loadConfig();
    const { http } = createConsoleServer({ assets: options.assets });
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
        console.log("Keep this window open.");
        if (options.open) openBrowser(`${url}/host`);
    });
}
