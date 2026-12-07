// The RCCG seal and the YAYA crest. The quiz is made for them, so they are on every screen,
// small on a phone and large on the TV. The picture files are different in each app (Vite gives
// a path, Next gives an object), so the app passes them in.

const SIZES = {
    sm: { seal: "h-8 w-8", crest: "h-9" },
    md: { seal: "h-12 w-12", crest: "h-14" },
    lg: { seal: "h-20 w-20", crest: "h-24" },
    /** For the 1920×1080 TV stage. */
    tv: { seal: "h-28 w-28", crest: "h-32" },
} as const;

type Props = {
    /** Where the pictures are. */
    rccg: string;
    yaya: string;
    size?: keyof typeof SIZES;
    className?: string;
};

export function HostLogos({ rccg, yaya, size = "md", className = "" }: Props) {
    const { seal, crest } = SIZES[size];
    return (
        <span className={`flex shrink-0 items-center gap-[0.35em] ${className}`}>
            <img src={rccg} alt="RCCG" className={`${seal} object-contain`} />
            <img src={yaya} alt="YAYA" className={`${crest} w-auto object-contain`} />
        </span>
    );
}
