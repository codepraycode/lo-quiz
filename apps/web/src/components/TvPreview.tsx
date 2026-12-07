"use client";

import "@lo-quiz/ui/fonts";
import { fitScale, QuestionView, STAGE } from "@lo-quiz/ui";
import { type ComponentProps, useEffect, useRef, useState } from "react";

/** The TV's 1920×1080 stage, shrunk to the width of the page. */
export function TvPreview(props: ComponentProps<typeof QuestionView>) {
    const frame = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);

    useEffect(() => {
        const element = frame.current;
        if (!element) return;
        const observer = new ResizeObserver(() => {
            setScale(fitScale(element.clientWidth, element.clientHeight));
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <figure>
            <div
                ref={frame}
                className="relative aspect-video overflow-hidden rounded-2xl border border-ink/10 shadow-card"
            >
                <div
                    className="absolute left-0 top-0 origin-top-left overflow-hidden bg-dusk font-body"
                    style={{
                        width: STAGE.width,
                        height: STAGE.height,
                        transform: `scale(${scale})`,
                    }}
                >
                    <QuestionView {...props} />
                </div>
            </div>
            <figcaption className="mt-1 text-sm text-mist">How the TV will show it</figcaption>
        </figure>
    );
}
