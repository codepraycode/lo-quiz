import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname } from "node:path";
import { HEALTH_RESPONSE } from "@lo-quiz/shared";
import { Server } from "socket.io";
import { addChannels, type Context } from "./channels";
import { createGame, type Game } from "./game";
import { createImageLinks, type ImageLinks } from "./image-links";

/** URL path → file on disk (inside the executable in a release). */
export type Assets = ReadonlyMap<string, string>;

const PAGE_ROUTES = new Set(["/", "/tv", "/host"]);

async function handleRequest(
    req: IncomingMessage,
    res: ServerResponse,
    assets: Assets,
    images: ImageLinks,
) {
    const path = new URL(req.url ?? "/", "http://console").pathname;

    if (path === "/health") {
        // Open to any origin: the cloud join page checks it (spec §4.4).
        res.writeHead(200, {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
        });
        res.end(JSON.stringify(HEALTH_RESPONSE));
        return;
    }

    // Only images the console has handed out an address for.
    const assetPath = PAGE_ROUTES.has(path) ? "/index.html" : path;
    const file = images.pathFor(path) ?? assets.get(assetPath);
    if (!file) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(
            assets.size === 0
                ? "In development the screens are at http://localhost:5173"
                : "Not found",
        );
        return;
    }

    res.writeHead(200, {
        "Content-Type": Bun.file(`x${extname(assetPath)}`).type,
        "Cache-Control": "no-cache",
    });
    res.end(Buffer.from(await Bun.file(file).arrayBuffer()));
}

type Options = {
    assets?: Assets;
    game?: Game;
    join?: Context["join"];
};

export function createConsoleServer({
    assets = new Map(),
    game = createGame(),
    join = () => ({ url: null, wifiName: "" }),
}: Options = {}) {
    const images = createImageLinks();
    const http = createServer((req, res) => {
        handleRequest(req, res, assets, images).catch((error) => {
            console.error(error);
            res.destroy();
        });
    });
    const io = new Server(http, { serveClient: false });

    // `/host` is added together with the host PIN (spec §4.1), never without it.
    addChannels(io, { game, images, join });

    return { http, io, game };
}
