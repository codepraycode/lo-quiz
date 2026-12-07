import { fitScale, STAGE } from "@lo-quiz/ui";
import { type ReactNode, useEffect, useState } from "react";

const windowScale = () => fitScale(window.innerWidth, window.innerHeight);

function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
}

/**
 * A fixed 1920×1080 page scaled to fit, so it looks the same on any TV or projector
 * (spec §4.4). Design inside it in plain pixels, like a slide. The TV only shows information:
 * there is no button on it. Full screen is the F key or a double click.
 */
export function Stage({ children }: { children: ReactNode }) {
    const [scale, setScale] = useState(windowScale);

    useEffect(() => {
        const resize = () => setScale(windowScale());
        const key = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() === "f" && !event.ctrlKey && !event.metaKey) {
                toggleFullscreen();
            }
        };
        window.addEventListener("resize", resize);
        window.addEventListener("keydown", key);
        window.addEventListener("dblclick", toggleFullscreen);
        return () => {
            window.removeEventListener("resize", resize);
            window.removeEventListener("keydown", key);
            window.removeEventListener("dblclick", toggleFullscreen);
        };
    }, []);

    return (
        <div className="fixed inset-0 overflow-hidden bg-deep">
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
        </div>
    );
}
