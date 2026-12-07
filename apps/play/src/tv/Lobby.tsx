import { formatGamePin, type TvState } from "@lo-quiz/shared";
import { strings } from "../strings";
import { HostLogos, Wordmark } from "./Brand";
import { QrCode } from "./QrCode";

type State = Extract<TvState, { screen: "lobby" }>;

const longDate = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });

function WifiIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-12 w-12 shrink-0 text-gold"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M2 8.8a15 15 0 0 1 20 0" />
            <path d="M5 12.5a10 10 0 0 1 14 0" />
            <path d="M8.5 16.2a5 5 0 0 1 7 0" />
            <path d="M12 20h.01" />
        </svg>
    );
}

export function Lobby({ state }: { state: State }) {
    const { exercise, branding, join, groups, registered } = state;
    const details = [
        exercise.lessonNo === null ? null : strings.lesson(exercise.lessonNo),
        exercise.lessonTopic,
        exercise.biblePassage,
        longDate(exercise.date),
    ].filter(Boolean);

    return (
        <div className="flex h-full flex-col gap-9 p-16">
            <header className="flex items-center gap-8">
                <Wordmark className="border-r-2 border-white/15 pr-8 text-6xl" />
                <div className="min-w-0 flex-1">
                    {branding.churchName && (
                        <p className="text-[32px] font-semibold text-gold">{branding.churchName}</p>
                    )}
                    <h1 className="truncate font-display text-6xl font-bold">{exercise.title}</h1>
                    <p className="text-[32px] text-mist">{details.join(" · ")}</p>
                </div>
                <HostLogos />
            </header>

            <div className="flex min-h-0 flex-1 gap-12">
                <section className="flex w-[700px] shrink-0 flex-col justify-center gap-6 rounded-[40px] border border-white/10 bg-surface/90 p-9 shadow-raised">
                    {join?.url ? (
                        <>
                            <p className="flex items-center gap-4 text-[36px] font-semibold">
                                <WifiIcon />
                                {join.wifiName ? strings.joinWifi(join.wifiName) : strings.sameWifi}
                            </p>
                            {join.pin && join.site ? (
                                <>
                                    <div className="rounded-3xl border border-gold/30 bg-gold/10 px-6 py-5 text-center">
                                        <p className="text-[28px] font-semibold uppercase tracking-[0.2em] text-gold">
                                            {strings.gamePin}
                                        </p>
                                        <p className="whitespace-nowrap font-display text-[112px] font-bold leading-[1.15] tracking-[0.04em] tabular-nums text-gold">
                                            {formatGamePin(join.pin)}
                                        </p>
                                        <p className="text-[30px] text-mist">
                                            {strings.gamePinAt(join.site)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-8">
                                        <QrCode value={join.url} size={220} />
                                        <div className="min-w-0 space-y-2">
                                            <p className="text-[30px] text-mist">
                                                {strings.orScan}
                                            </p>
                                            <p className="break-all text-[26px] font-bold text-gold">
                                                {join.url}
                                            </p>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="flex flex-col items-center gap-5 text-center">
                                    <QrCode value={join.url} size={420} />
                                    <p className="text-[32px] text-mist">{strings.scanOrType}</p>
                                    <p className="text-[44px] font-bold text-gold">{join.url}</p>
                                </div>
                            )}
                        </>
                    ) : (
                        <p className="text-center text-[40px]">{strings.noAddress}</p>
                    )}
                </section>

                <section className="min-w-0 flex-1">
                    <p className="mb-6 font-display text-6xl font-bold">
                        {strings.joined(registered)}
                    </p>
                    {/* Up to 20 groups: two columns of ten. */}
                    <ul className="grid grid-cols-2 gap-x-5 gap-y-2.5">
                        {groups.map((group) => (
                            <li
                                key={group.name}
                                className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.06] px-6 py-1.5 text-[32px]"
                            >
                                <span className="truncate">{group.name}</span>
                                <span className="font-bold tabular-nums text-gold">
                                    {group.members}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}
