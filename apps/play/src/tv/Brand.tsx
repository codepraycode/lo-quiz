// Lo! Quiz is the product; RCCG and YAYA are its hosts, so their logos frame it.
import { HostLogos as Logos, Wordmark as Mark } from "@lo-quiz/ui";
import rccg from "@lo-quiz/ui/brand/rccg.png";
import yaya from "@lo-quiz/ui/brand/yaya.png";

export function Wordmark({ className }: { className: string }) {
    return <Mark className={className} />;
}

/** The big pictures: this is the TV. */
export function HostLogos({ size = "tv" }: { size?: "md" | "lg" | "tv" }) {
    return <Logos rccg={rccg} yaya={yaya} size={size} />;
}
