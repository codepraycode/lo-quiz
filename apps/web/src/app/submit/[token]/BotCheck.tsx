"use client";

import { useEffect, useRef } from "react";

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
    render: (box: HTMLElement, options: Record<string, unknown>) => string;
    remove: (id: string) => void;
};
declare global {
    interface Window {
        turnstile?: Turnstile;
    }
}

type Props = { siteKey: string; onToken: (token: string | null) => void };

/**
 * Cloudflare's bot check, shown only when switched on. Each result works once, so give this a
 * new `key` after every send.
 */
export function BotCheck({ siteKey, onToken }: Props) {
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let widget: string | undefined;
        const render = () => {
            if (!box.current || !window.turnstile || widget !== undefined) return;
            widget = window.turnstile.render(box.current, {
                sitekey: siteKey,
                theme: "dark",
                callback: onToken,
                "expired-callback": () => onToken(null),
            });
        };

        let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
        if (!script) {
            script = document.createElement("script");
            script.src = SCRIPT;
            document.head.append(script);
        }
        script.addEventListener("load", render);
        render();

        return () => {
            script.removeEventListener("load", render);
            if (widget !== undefined) window.turnstile?.remove(widget);
            onToken(null);
        };
    }, [siteKey, onToken]);

    return <div ref={box} />;
}
