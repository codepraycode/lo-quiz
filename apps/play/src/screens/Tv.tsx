import { Stage } from "../components/Stage";
import "../fonts";
import { strings } from "../strings";
import { useConnection } from "../useConnection";
import { useWakeLock } from "../useWakeLock";
import { Screen } from "./Screen";

export default function Tv() {
    useWakeLock();
    const status = useConnection("/screen");

    return (
        <Stage>
            <Screen title={strings.tv} status={status} />
        </Stage>
    );
}
