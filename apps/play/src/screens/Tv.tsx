import { tvStateSchema } from "@lo-quiz/shared";
import { Stage } from "../components/Stage";
import "@lo-quiz/ui/fonts";
import { strings } from "../strings";
import { useSoundBlocked } from "../tv/sound";
import { TvView } from "../tv/TvView";
import { useChannel } from "../useChannel";
import { useWakeLock } from "../useWakeLock";

export default function Tv() {
    useWakeLock();
    const { state, connected, refused, clockOffset } = useChannel("/screen", tvStateSchema);

    const blocked = useSoundBlocked(state !== null && "sound" in state && state.sound);

    const notice =
        refused === "protocol_mismatch"
            ? strings.outdated
            : state === null
              ? strings.connecting
              : !connected
                ? strings.reconnecting
                : blocked
                  ? strings.clickForSound
                  : null;

    return (
        <Stage>
            {state && <TvView state={state} clockOffset={clockOffset} />}
            {notice && (
                <p
                    role="status"
                    className="absolute inset-x-0 bottom-0 bg-royal-deep/95 py-3 text-center text-[32px] text-gold"
                >
                    {notice}
                </p>
            )}
        </Stage>
    );
}
