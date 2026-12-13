import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname } from "node:path";
import { HEALTH_RESPONSE } from "@lo-quiz/shared";
import { Server } from "socket.io";
import { addChannels } from "./channels";
import type { Cloud, CloudState } from "./cloud";
import { createDownloads } from "./downloads";
import { createGame, type Game } from "./game";
import { createHeartbeat } from "./heartbeat";
import { hostChannel } from "./host-channel";
import { createHostPin } from "./host-pin";
import { createImageLinks, type ImageLinks } from "./image-links";
import type { InternetSignal } from "./internet";
import { NOT_FOUND_PAGE } from "./not-found-page";
import { createPinLockout } from "./pin-lockout";
import type { Preflight } from "./preflight";
import {
    memorySettings,
    memorySubmissions,
    noOldGames,
    type OldGames,
    type Settings,
    type Submissions,
} from "./store";
import { createTunnel, type Tunnel } from "./tunnel";
import { createUploads } from "./uploads";
import { wifiQr } from "./wifi";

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
        // Open to any origin, for checking that the console is up (spec §4.4).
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
        // A person who mistyped an address gets a page with the way back; anything else, plain words.
        const person = (req.headers.accept ?? "").includes("text/html") && assets.size > 0;
        res.writeHead(404, {
            "Content-Type": person ? "text/html; charset=utf-8" : "text/plain; charset=utf-8",
        });
        res.end(
            person
                ? NOT_FOUND_PAGE
                : assets.size === 0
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
    /** Where phones should go, or null if the laptop is on no network. */
    joinUrl?: () => string | null;
    settings?: Settings;
    exercisesDir?: string;
    cloud?: Cloud;
    /** Where downloaded exercises are kept. */
    downloadsDir?: string;
    submissions?: Submissions;
    oldGames?: OldGames;
    /** Where results files are saved. */
    resultsDir?: string;
    /** The start-up check's warnings, measured when asked. */
    preflight?: Preflight;
    wifiName?: () => Promise<string | null>;
    internet?: InternetSignal;
    tunnel?: Tunnel;
    /** Ends the program; tests leave it out. */
    quit?: () => void;
    version?: string;
    /** The cloud website's address, shown beside the game PIN: `loquiz.example.com`. */
    siteHost?: string;
};

const NO_CLOUD: CloudState = {
    activated: false,
    usable: false,
    revoked: false,
    problems: [],
    warnings: [],
    updateUrl: null,
};
/** For tests and tools that run without a cloud. */
const noCloud: Cloud = {
    status: async () => NO_CLOUD,
    check: async () => NO_CLOUD,
    activate: async () => ({ ...NO_CLOUD, problems: ["No cloud is set up."] }),
    read: async () => ({ ok: false, problem: "No cloud is set up." }),
    post: async () => ({ ok: false, code: null, problem: "No cloud is set up." }),
    deviceId: () => null,
};

export function createConsoleServer({
    assets = new Map(),
    game = createGame(),
    joinUrl = () => null,
    settings = memorySettings(),
    exercisesDir = "",
    cloud = noCloud,
    downloadsDir = "",
    submissions = memorySubmissions(),
    oldGames = noOldGames,
    resultsDir = "",
    preflight = () => [],
    wifiName = async () => null,
    internet = async () => null,
    tunnel = createTunnel({ command: null, port: 0 }),
    quit = () => {},
    version = "0.0.0-dev",
    siteHost = "",
}: Options = {}) {
    const images = createImageLinks();
    const http = createServer((req, res) => {
        handleRequest(req, res, assets, images).catch((error) => {
            console.error(error);
            res.destroy();
        });
    });
    const io = new Server(http, {
        serveClient: false,
        // A silent Wi-Fi drop is noticed in about 15 s. The default is 45 s, longer than a question.
        pingInterval: 10_000,
        pingTimeout: 5_000,
    });

    const downloads = createDownloads({ cloud, folder: downloadsDir });
    const join = () => ({
        url: joinUrl(),
        wifiName: settings.get("wifiName") ?? "",
        wifiQr: wifiQr(settings),
        onlineUrl: tunnel.url() ?? undefined,
    });
    const site = (exerciseId: string) =>
        siteHost && cloud.deviceId() !== null && downloads.has(exerciseId) ? siteHost : null;
    const context = { game, images, join, site };
    addChannels(io, context);
    const pin = createHostPin(settings, createPinLockout(), () => game.now());
    const uploads = createUploads({
        game,
        cloud,
        store: submissions,
        oldGames,
        isDownloaded: downloads.has,
        resultsDir,
        consoleVersion: version,
    });
    createHeartbeat({ game, cloud, join, isDownloaded: downloads.has });
    hostChannel(io.of("/host"), {
        ...context,
        pin,
        settings,
        exercisesDir,
        cloud,
        downloads,
        uploads,
        oldGames,
        preflight,
        wifiName,
        internet,
        tunnel,
        quit,
    });

    return { http, io, game };
}
