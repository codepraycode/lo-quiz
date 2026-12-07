import { button, fitScale, STAGE } from "@lo-quiz/ui";
import { type ReactNode, useEffect, useState } from "react";
import { strings } from "../strings";

const windowScale = () => fitScale(window.innerWidth, window.innerHeight);

/**
 * A fixed 1920×1080 page scaled to fit, so it looks the same on any TV or projector
 * (spec §4.4). Design inside it in plain pixels, like a slide.
 */
export function Stage({ children }: { children: ReactNode }) {
    const [scale, setScale] = useState(windowScale);
    const [full, setFull] = useState(false);

    useEffect(() => {
        const resize = () => setScale(windowScale());
        const changed = () => setFull(document.fullscreenElement !== null);
        window.addEventListener("resize", resize);
        document.addEventListener("fullscreenchange", changed);
        return () => {
            window.removeEventListener("resize", resize);
            document.removeEventListener("fullscreenchange", changed);
        };
    }, []);

    return (
        <div className="fixed inset-0 overflow-hidden bg-royal-deep">
            <div
                className="absolute left-1/2 top-1/2 overflow-hidden bg-dusk font-body text-white"
                style={{
                    width: STAGE.width,
                    height: STAGE.height,
                    transform: `translate(-50%, -50%) scale(${scale})`,
                }}
            >
                {children}
            </div>
            {!full && (
                <button
                    type="button"
                    className={`${button("ghostOnStage", "sm")} absolute bottom-3 right-3`}
                    onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
                >
                    ⛶ {strings.fullscreen}
                </button>
            )}
        </div>
    );
}
