import { AnswerOption } from "./AnswerOption";

type Props = {
    /** "Question 4 of 12". The words come from the app. */
    heading: string;
    secondsLeft: number;
    prompt: string;
    options: readonly string[];
    imageUrl?: string | null;
    /** "3 of 20 answered". */
    footer: string;
    /** How many have answered, from 0 to 1: drawn as a bar. */
    progress?: number;
};

/**
 * An open question as the TV shows it, drawn on the 1920×1080 stage. The TV screen and the
 * question editor's preview both use it, so what an admin sees is what the room will see.
 */
export function QuestionView({
    heading,
    secondsLeft,
    prompt,
    options,
    imageUrl,
    footer,
    progress = 0,
}: Props) {
    return (
        <div className="flex h-full flex-col gap-8 p-16 text-white">
            <header className="flex items-center justify-between">
                <p className="text-[40px] font-semibold uppercase tracking-[0.12em] text-white/80">
                    {heading}
                </p>
                <p className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-gold bg-gold/15 font-display text-8xl font-bold tabular-nums text-gold">
                    {secondsLeft}
                </p>
            </header>
            <h1 className="break-words font-display text-6xl font-bold leading-tight">{prompt}</h1>
            {/* The picture takes whatever room is left. */}
            <div className="min-h-0 flex-1">
                {imageUrl && (
                    <img src={imageUrl} alt="" className="mx-auto h-full object-contain" />
                )}
            </div>
            <div className="grid grid-cols-2 gap-6">
                {options.map((text, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                    <AnswerOption key={index} index={index} text={text} size="tv" variant="plain" />
                ))}
            </div>
            {/* A reading, not a button: how many of the room have answered. */}
            <div className="mx-auto w-[900px] space-y-3 text-center">
                <div className="h-4 overflow-hidden rounded-full bg-white/20">
                    <div
                        className="h-full rounded-full bg-gold transition-[width] duration-500"
                        style={{
                            width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`,
                        }}
                    />
                </div>
                <p className="text-[36px] text-white/85">{footer}</p>
            </div>
        </div>
    );
}
