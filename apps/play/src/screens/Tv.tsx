import { strings } from "../strings";
import { useConnection } from "../useConnection";
import { Screen } from "./Screen";

export default function Tv() {
    return <Screen title={strings.tv} status={useConnection("/screen")} />;
}
