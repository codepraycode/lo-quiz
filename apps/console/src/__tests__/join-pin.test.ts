import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { gamePin, hostStateSchema, tvStateSchema } from "@lo-quiz/shared";
import { type Context, tvState } from "../channels";
import { createGame } from "../game";
import { hostState } from "../host-channel";
import { createImageLinks } from "../image-links";

const SESSION = "4f1c2a9e-7b3d-4c58-9a10-5e6f7a8b9c0d";
const sample = await Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json")).json();

function lobby(site: Context["site"]) {
    const game = createGame();
    game.apply(
        { type: "load_exercise", package: sample },
        { type: "open_lobby", sessionId: SESSION, settings: { groupCount: 2 } },
    );
    const context: Context = {
        game,
        images: createImageLinks(),
        join: () => ({ url: "http://192.168.1.20:4747", wifiName: "Hall" }),
        site,
    };
    return context;
}

describe("the game PIN in the lobby", () => {
    test("is shown, with the website to type it on, when the cloud knows the quiz", () => {
        const context = lobby(() => "loquiz.example.com");
        const expected = {
            url: "http://192.168.1.20:4747",
            wifiName: "Hall",
            pin: gamePin(SESSION),
            site: "loquiz.example.com",
        };
        const tv = tvState(context);
        const host = hostState(context);
        tvStateSchema.parse(tv);
        hostStateSchema.parse(host);
        expect(tv).toMatchObject({ screen: "lobby", join: expected });
        expect(host).toMatchObject({ screen: "lobby", join: expected });
    });

    test("is left out when the cloud doesn't know the quiz, so no PIN is shown that fails", () => {
        const tv = tvState(lobby(() => null));
        tvStateSchema.parse(tv);
        expect(tv).toMatchObject({ join: { pin: null, site: null } });
    });

    test("asks about this game's exercise", () => {
        const asked: string[] = [];
        tvState(
            lobby((exerciseId) => {
                asked.push(exerciseId);
                return null;
            }),
        );
        expect(asked).toEqual([sample.exercise.id]);
    });

    test("is not part of any other screen", () => {
        const context = lobby(() => "loquiz.example.com");
        context.game.apply(
            {
                type: "register",
                participantId: "00000000-0000-0000-0000-0000000000a1",
                sessionToken: "t",
                fullName: "Test Player",
                phone: "08030000001",
            },
            { type: "start" },
        );
        const started = tvState(context);
        expect(started.screen).toBe("question_ready");
        expect(JSON.stringify(started)).not.toContain(gamePin(SESSION));
    });
});
