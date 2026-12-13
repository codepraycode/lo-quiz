// The `/host` channel: the game dashboard, behind the host PIN (spec §4.1).

import { randomUUID } from "node:crypto";
import { type HostEvent, type HostState, hostMessages } from "@lo-quiz/shared";
import type { Namespace, Socket } from "socket.io";
import type { z } from "zod";
import {
    type Context,
    fail,
    handle,
    onProtocol,
    type ReplyBody,
    sendState,
    withImageUrls,
    withJoin,
} from "./channels";
import { clientOf } from "./client-address";
import type { Cloud } from "./cloud";
import type { Downloads } from "./downloads";
import type { Action } from "./engine/types";
import { hostView } from "./engine/views";
import { listExercises, loadExercise } from "./exercises";
import type { HostPin } from "./host-pin";
import type { InternetSignal } from "./internet";
import type { Preflight } from "./preflight";
import type { OldGames, Settings } from "./store";
import type { Tunnel } from "./tunnel";
import type { Uploads } from "./uploads";
import { rememberWifi, wifiKey } from "./wifi";

export type HostContext = Context & {
    pin: HostPin;
    settings: Settings;
    exercisesDir: string;
    cloud: Cloud;
    downloads: Downloads;
    uploads: Uploads;
    oldGames: OldGames;
    preflight: Preflight;
    /** The name of the laptop's Wi-Fi, or null if it can't be read. */
    wifiName: () => Promise<string | null>;
    internet: InternetSignal;
    tunnel: Tunnel;
    /** Ends the program. */
    quit: () => void;
};

export function hostState(context: Context): HostState {
    const { game, images } = context;
    return withJoin(withImageUrls(hostView(game.state()), images), context) as HostState;
}

export function hostChannel(namespace: Namespace, context: HostContext) {
    const { game, pin, settings, exercisesDir, cloud, downloads, uploads, oldGames, preflight } =
        context;
    // The internet is only used between games (spec §5).
    const betweenGames = () => ["idle", "loaded"].includes(game.state().phase);
    const signedIn = () => [...namespace.sockets.values()].filter((s) => s.data.signedIn);

    onProtocol(namespace);
    namespace.use(async (socket, next) => {
        const client = clientOf(socket.handshake);
        socket.data.onLaptop = client.onLaptop;

        const given = socket.handshake.auth.pin;
        if (typeof given !== "string") {
            // The laptop may connect without a PIN, but only to set one.
            if (client.onLaptop) return next();
            return next(new Error(pin.isSet() ? "bad_pin" : "pin_not_set"));
        }
        const checked = await pin.check(given, client.address);
        if (checked !== "ok") return next(new Error(checked));
        socket.data.signedIn = true;
        next();
    });

    const update = (socket: Socket) => sendState(socket, hostState(context));

    namespace.on("connection", (socket) => {
        socket.emit("sync:clock", { serverNow: game.now() });
        if (socket.data.signedIn) update(socket);

        /** Every message but setting the PIN needs a signed-in dashboard. */
        const on = <E extends Exclude<HostEvent, "host:setPin">>(
            event: E,
            run: (payload: z.output<(typeof hostMessages)[E]>) => ReplyBody | Promise<ReplyBody>,
        ) => {
            const schema: z.ZodType<z.output<(typeof hostMessages)[E]>> = hostMessages[
                event
            ] as never; // TypeScript can't follow a schema picked by a generic key.
            handle(socket, event, schema, (payload) =>
                socket.data.signedIn ? run(payload) : fail("bad_pin"),
            );
        };

        const apply = (action: Action): ReplyBody => {
            const applied = game.apply(action);
            return applied.ok ? { ok: true } : applied;
        };

        handle(socket, "host:setPin", hostMessages["host:setPin"], async (payload) => {
            if (!socket.data.onLaptop) return fail("laptop_only");
            await pin.set(payload.pin);
            if (payload.pin.length < 6) context.tunnel.stop();
            // A new PIN signs every other dashboard out.
            for (const other of signedIn()) if (other !== socket) other.disconnect(true);
            socket.data.signedIn = true;
            update(socket);
            return { ok: true };
        });

        on("host:exercises", async () => {
            // Asked for on the setup screen; the network is left alone during a game.
            if (betweenGames() && rememberWifi(settings, await context.wifiName())) game.refresh();
            return {
                ok: true,
                exercises: [...(await downloads.list()), ...(await listExercises(exercisesDir))],
                wifiName: settings.get("wifiName") ?? "",
                wifiQr: Boolean(settings.get("wifiKey")),
            };
        });

        on("host:openLobby", async ({ file, downloaded, settings: chosen }) => {
            // A revoked laptop opens no game, whatever the exercise (spec §5.2).
            if ((await cloud.status()).revoked) return fail("device_revoked");
            const loaded = downloaded
                ? await downloads.load(file)
                : await loadExercise(exercisesDir, file);
            if (!loaded.ok) return fail("invalid_payload");
            const applied = game.apply(
                { type: "load_exercise", package: loaded.exercise },
                { type: "open_lobby", sessionId: randomUUID(), settings: chosen },
            );
            return applied.ok ? { ok: true } : applied;
        });

        on("host:cloudExercises", async () =>
            betweenGames() ? { ok: true, ...(await downloads.available()) } : fail("wrong_state"),
        );

        on("host:download", async ({ exerciseId }) =>
            betweenGames()
                ? { ok: true, ...(await downloads.download(exerciseId)) }
                : fail("wrong_state"),
        );

        on("host:results", () => ({ ok: true, ...uploads.list() }));

        on("host:sendResults", async () => {
            // A finished game still on screen counts as between games for this.
            if (!["idle", "loaded", "ended", "submitted"].includes(game.state().phase)) {
                return fail("wrong_state");
            }
            await uploads.retry();
            return { ok: true, ...uploads.list() };
        });

        on("host:saveResults", async ({ sessionId }) => ({
            ok: true,
            path: await uploads.save(sessionId),
        }));

        on("host:oldGames", () =>
            socket.data.onLaptop ? { ok: true, count: oldGames.count() } : fail("laptop_only"),
        );

        on("host:deleteOldGames", () => {
            if (!socket.data.onLaptop) return fail("laptop_only");
            oldGames.deleteAll();
            return { ok: true, count: oldGames.count() };
        });

        // Only reads the laptop, so it is fine at any time, even during a game.
        on("host:preflight", () => ({ ok: true, warnings: preflight() }));

        on("host:cloud", async () => ({ ok: true, ...(await cloud.status()) }));

        on("host:checkCloud", async () =>
            betweenGames() ? { ok: true, ...(await cloud.check()) } : fail("wrong_state"),
        );

        on("host:activate", async ({ code }) =>
            betweenGames() ? { ok: true, ...(await cloud.activate(code)) } : fail("wrong_state"),
        );

        on("host:online", async ({ on: wanted }) => {
            if (!socket.data.onLaptop) return fail("laptop_only");
            const { tunnel } = context;
            let problem: string | null = null;
            if (wanted === false) tunnel.stop();
            if (wanted) {
                // No network call once a question is coming or open.
                if (["question_ready", "question_open"].includes(game.state().phase)) {
                    return fail("wrong_state");
                }
                // The address reaches this dashboard too, so a short PIN isn't enough.
                problem =
                    settings.get("hostPinStrong") === "yes"
                        ? await tunnel.start()
                        : "First set a host PIN of 6 digits: sign out, then Set a new PIN.";
            }
            // The lobby and the join page carry the address.
            if (wanted !== undefined) game.refresh();
            return { ok: true, onlineUrl: tunnel.url() ?? "", problem };
        });

        // For a laptop that opened it with no window, so there is nothing else to close.
        on("host:quit", () => {
            if (!socket.data.onLaptop) return fail("laptop_only");
            if (!betweenGames()) return fail("wrong_state");
            context.quit();
            return { ok: true };
        });

        on("host:internet", async () => ({ ok: true, level: await context.internet() }));

        on("host:setWifiName", (next) => {
            const before = {
                wifiName: settings.get("wifiName") ?? "",
                key: settings.get("wifiKey") ?? "",
            };
            settings.set("wifiKey", wifiKey(before, next));
            settings.set("wifiName", next.wifiName);
            game.refresh();
            return { ok: true };
        });

        on("host:newGame", () => {
            const { phase } = game.state();
            if (phase !== "ended" && phase !== "submitted") return fail("wrong_state");
            game.reset();
            return { ok: true };
        });

        on("host:configure", (payload) => apply({ type: "configure", settings: payload.settings }));
        on("host:start", () => apply({ type: "start" }));
        on("host:next", () => apply({ type: "next" }));
        on("host:skip", () => apply({ type: "skip" }));
        on("host:pause", () => apply({ type: "pause" }));
        on("host:resume", () => apply({ type: "resume" }));
        on("host:end", () => apply({ type: "end" }));
        on("host:moveParticipant", (payload) => apply({ type: "move_participant", ...payload }));
        on("host:removeParticipant", (payload) =>
            apply({ type: "remove_participant", ...payload }),
        );
    });

    game.subscribe(() => {
        for (const socket of signedIn()) update(socket);
    });
}
