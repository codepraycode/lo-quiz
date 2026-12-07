import type { TvState } from "@lo-quiz/shared";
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

export function Lobby({ state }: { state: State }) {
    const { exercise, branding, join, groups, registered } = state;
    const details = [
        exercise.lessonNo === null ? null : strings.lesson(exercise.lessonNo),
        exercise.lessonTopic,
        exercise.biblePassage,
        longDate(exercise.date),
    ].filter(Boolean);

    return (
        <div className="flex h-full flex-col gap-10 p-16">
            <header className="flex items-center gap-8">
                <Wordmark className="border-r-2 border-white/20 pr-8 text-6xl" />
                <div className="min-w-0 flex-1">
                    {branding.churchName && (
                        <p className="text-[32px] text-gold">{branding.churchName}</p>
                    )}
                    <h1 className="truncate font-display text-6xl font-bold">{exercise.title}</h1>
                    <p className="text-[32px] opacity-80">{details.join(" · ")}</p>
                </div>
                <HostLogos />
            </header>

            <div className="flex min-h-0 flex-1 gap-16">
                <section className="flex w-[640px] shrink-0 flex-col items-center gap-5 text-center">
                    {join?.url ? (
                        <>
                            <p className="text-[40px] font-semibold">
                                {join.wifiName ? strings.joinWifi(join.wifiName) : strings.sameWifi}
                            </p>
                            <QrCode value={join.url} size={500} />
                            <p className="text-[32px] opacity-80">{strings.scanOrType}</p>
                            <p className="text-[44px] font-bold text-gold">{join.url}</p>
                        </>
                    ) : (
                        <p className="text-[40px]">{strings.noAddress}</p>
                    )}
                </section>

                <section className="min-w-0 flex-1">
                    <p className="mb-6 font-display text-6xl font-bold">
                        {strings.joined(registered)}
                    </p>
                    {/* Up to 20 groups: two columns of ten. */}
                    <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
                        {groups.map((group) => (
                            <li
                                key={group.name}
                                className="flex justify-between gap-4 rounded-xl bg-white/10 px-6 py-1.5 text-[32px]"
                            >
                                <span className="truncate">{group.name}</span>
                                <span className="font-bold tabular-nums">{group.members}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}
