import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const consoleUrl = `http://localhost:${process.env.LOQUIZ_PORT ?? 4747}`;

export default defineConfig({
    plugins: [react()],
    build: {
        // Set on purpose: Vite's default would exclude iOS 15 phones. Don't remove.
        target: ["chrome87", "safari15", "ios15"],
        cssTarget: ["chrome87", "safari15", "ios15"],
        manifest: true,
    },
    server: {
        host: true, // lets a phone on the same Wi-Fi open the dev server
        port: 5173,
        strictPort: true,
        proxy: {
            // `xfwd` tells the console who is really connecting: only the laptop may set the PIN.
            "/socket.io": { target: consoleUrl, ws: true, xfwd: true },
            "/health": consoleUrl,
            "/files": consoleUrl,
        },
    },
});
