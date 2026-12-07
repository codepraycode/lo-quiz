import { HostLogos } from "@lo-quiz/ui";
import rccg from "@lo-quiz/ui/brand/rccg-sm.png";
import yaya from "@lo-quiz/ui/brand/yaya-sm.png";

/** The RCCG seal and the YAYA crest, small: for phones and the host dashboard. */
export function Logos(props: Omit<Parameters<typeof HostLogos>[0], "rccg" | "yaya">) {
    return <HostLogos rccg={rccg} yaya={yaya} {...props} />;
}
