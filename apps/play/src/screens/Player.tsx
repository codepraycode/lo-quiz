import { strings } from "../strings";
import { useConnection } from "../useConnection";
import { Screen } from "./Screen";

export function Player() {
    return <Screen title={strings.player} status={useConnection("/play")} />;
}
