import { oldGamesReplySchema } from "@lo-quiz/shared";
import { useCallback, useEffect, useState } from "react";
import { strings } from "../strings";
import { BUTTON, PANEL } from "./ui";

type Send = (event: string, payload?: object) => Promise<unknown>;

/** Games kept on the laptop that no upload will ever clear (spec §7.2). */
export function OldGamesPanel({ send }: { send: Send }) {
    const [count, setCount] = useState(0);
    const [failed, setFailed] = useState(false);

    // A dashboard that isn't on the laptop is refused, so it never sees the panel.
    const ask = useCallback(
        async (event: string) => {
            const reply = oldGamesReplySchema.safeParse(await send(event));
            if (!reply.success || !reply.data.ok) return false;
            setCount(reply.data.count);
            return true;
        },
        [send],
    );

    useEffect(() => {
        ask("host:oldGames");
    }, [ask]);

    async function remove() {
        if (!window.confirm(strings.dashboard.confirmDeleteOldGames)) return;
        setFailed(!(await ask("host:deleteOldGames")));
    }

    return <OldGamesView {...{ count, failed, remove }} />;
}

type ViewProps = { count: number; failed: boolean; remove: () => void };

export function OldGamesView({ count, failed, remove }: ViewProps) {
    const text = strings.dashboard;
    if (count === 0) return null;
    return (
        <section className={`${PANEL} space-y-3`}>
            <p>{text.oldGames(count)}</p>
            <button type="button" className={BUTTON} onClick={remove}>
                {text.deleteOldGames}
            </button>
            {failed && (
                <p role="alert" className="text-emberink">
                    {text.oldGamesNotDeleted}
                </p>
            )}
        </section>
    );
}
