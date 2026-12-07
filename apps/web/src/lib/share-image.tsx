// The picture that appears when a link to Lo! Quiz is shared (Open Graph and Twitter use the same
// one). It is drawn here, once, when the app is built.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SHARE_ALT =
    "Lo! Quiz: a live group quiz for the RCCG YAYA Sunday School, with a group standings table.";
export const SHARE_SIZE = { width: 1200, height: 630 };

const dataUri = (bytes: Buffer) => `data:image/png;base64,${bytes.toString("base64")}`;

// Read once, from files named in full so the build knows exactly which ones the picture needs.
// `process.cwd()` is `apps/web` when building.
const [bold, regular, rccg, yaya] = await Promise.all([
    readFile(join(process.cwd(), "fonts/NotoSans-Bold.ttf")),
    readFile(join(process.cwd(), "fonts/NotoSans-Regular.ttf")),
    readFile(join(process.cwd(), "../../packages/ui/src/brand/rccg.png")),
    readFile(join(process.cwd(), "../../packages/ui/src/brand/yaya.png")),
]);

// The same colours as the app (`packages/shared/src/tokens.ts`). Written out because this
// drawing tool understands plain CSS only.
const GOLD = "#F6B92B";
const INK = "#1B1446";
const MIST = "#5D5784";

const GROUPS = [
    { name: "Faith", score: "7.50", share: 100 },
    { name: "Hope", score: "6.25", share: 84 },
    { name: "Love", score: "5.00", share: 68 },
];

export async function shareImage() {
    return new ImageResponse(
        <div
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                padding: "0 72px",
                fontFamily: "Noto Sans",
                color: "white",
                backgroundColor: "#190F63",
                backgroundImage:
                    "radial-gradient(circle at 50% 125%, rgba(246,185,43,0.38), rgba(246,185,43,0) 48%), linear-gradient(135deg, #190F63 0%, #2F1FA0 58%, #4B36D6 100%)",
            }}
        >
            {/* Fine dots across the stage: the same quiet texture the screens use. */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage:
                        "radial-gradient(rgba(255,255,255,0.16) 1.5px, rgba(255,255,255,0) 2px)",
                    backgroundSize: "26px 26px",
                }}
            />
            <div style={{ display: "flex", flexDirection: "column", width: 620 }}>
                <div style={{ display: "flex", alignItems: "center" }}>
                    {/* biome-ignore lint/performance/noImgElement: this is an image file, not a page. */}
                    <img src={dataUri(rccg)} width={84} height={84} alt="" />
                    {/* biome-ignore lint/performance/noImgElement: this is an image file, not a page. */}
                    <img
                        src={dataUri(yaya)}
                        width={60}
                        height={84}
                        alt=""
                        style={{ marginLeft: 18 }}
                    />
                </div>
                <div
                    style={{
                        marginTop: 34,
                        fontSize: 26,
                        fontWeight: 700,
                        letterSpacing: 5,
                        color: GOLD,
                    }}
                >
                    RCCG YAYA SUNDAY SCHOOL
                </div>
                <div
                    style={{
                        marginTop: 8,
                        fontSize: 150,
                        fontWeight: 700,
                        lineHeight: 1.05,
                        letterSpacing: -4,
                        display: "flex",
                    }}
                >
                    Lo<span style={{ color: GOLD }}>!</span>&nbsp;Quiz
                </div>
                <div style={{ marginTop: 14, fontSize: 40, color: "rgba(255,255,255,0.88)" }}>
                    Join with a PIN. Win as a group.
                </div>
            </div>

            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    marginLeft: 40,
                    width: 400,
                    padding: 34,
                    borderRadius: 32,
                    backgroundColor: "white",
                    color: INK,
                    transform: "rotate(2.5deg)",
                    boxShadow: "0 24px 60px rgba(10,5,60,0.5)",
                }}
            >
                <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4, color: "#9A6200" }}>
                    STANDINGS
                </div>
                {GROUPS.map((group, index) => (
                    <div
                        key={group.name}
                        style={{ display: "flex", flexDirection: "column", marginTop: 26 }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: 32,
                                fontWeight: 700,
                            }}
                        >
                            <span>
                                {index + 1}. {group.name}
                            </span>
                            <span>{group.score}</span>
                        </div>
                        <div
                            style={{
                                display: "flex",
                                marginTop: 10,
                                height: 16,
                                borderRadius: 8,
                                backgroundColor: "#F3ECDA",
                            }}
                        >
                            <div
                                style={{
                                    width: `${group.share}%`,
                                    height: 16,
                                    borderRadius: 8,
                                    backgroundColor: index === 0 ? GOLD : "#6C4CF0",
                                }}
                            />
                        </div>
                    </div>
                ))}
                <div style={{ marginTop: 26, fontSize: 22, color: MIST }}>
                    Groups, never individuals
                </div>
            </div>
        </div>,
        {
            ...SHARE_SIZE,
            fonts: [
                { name: "Noto Sans", data: bold, weight: 700, style: "normal" },
                { name: "Noto Sans", data: regular, weight: 400, style: "normal" },
            ],
        },
    );
}
