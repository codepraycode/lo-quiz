import { formatGamePin, type TvState } from "@lo-quiz/shared";
import { ScriptureText } from "@lo-quiz/ui";
import { motion } from "motion/react";
import { Fragment, type ReactNode } from "react";
import { strings } from "../strings";
import { HostLogos, Wordmark } from "./Brand";
import { cardLayout } from "./cards";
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
            className="h-8 w-8 shrink-0 text-white/70"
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
    // The Bible passage is shown as a reference chip; the rest is plain words.
    const details: ReactNode[] = [
        exercise.lessonNo === null ? null : strings.lesson(exercise.lessonNo),
        exercise.lessonTopic,
        exercise.biblePassage && <ScriptureText text={exercise.biblePassage} tone="stage" />,
        longDate(exercise.date),
    ].filter(Boolean);
    const most = Math.max(1, ...groups.map((group) => group.members));
    const size = cardLayout(groups.length);

    return (
        <div className="flex h-full flex-col gap-8 p-14">
            <header className="flex items-center gap-8">
                <Wordmark className="border-r-2 border-white/25 pr-8 text-6xl" />
                <div className="min-w-0 flex-1">
                    {branding.churchName && (
                        <p className="text-[32px] font-semibold text-gold">{branding.churchName}</p>
                    )}
                    <h1 className="truncate font-display text-6xl font-bold">{exercise.title}</h1>
                    <p className="flex flex-wrap items-center gap-x-3 text-[32px] text-white/80">
                        {details.map((detail, index) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: the details have one fixed order.
                            <Fragment key={index}>
                                {index > 0 && <span aria-hidden="true">·</span>}
                                <span>{detail}</span>
                            </Fragment>
                        ))}
                    </p>
                </div>
                <HostLogos size="tv" />
            </header>

            <div className="flex min-h-0 flex-1 gap-10">
                {/* The groups: who is joining, and where. This is what the room watches. */}
                <section className="flex min-w-0 flex-1 flex-col gap-6">
                    <p className="font-display text-[72px] font-bold leading-none">
                        {strings.joined(registered)}
                    </p>
                    <ul className={`grid min-h-0 flex-1 auto-rows-fr gap-4 ${size.cols}`}>
                        {groups.map((group, index) => (
                            <li
                                key={group.name}
                                className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-5"
                            >
                                <p className={`flex items-center gap-3 font-semibold ${size.name}`}>
                                    <span
                                        aria-hidden="true"
                                        className="flex h-[1.6em] w-[1.6em] shrink-0 items-center justify-center rounded-full bg-white/15 font-display text-[0.8em] font-bold"
                                    >
                                        {String.fromCharCode(65 + index)}
                                    </span>
                                    <span className="truncate">{group.name}</span>
                                </p>
                                {/* The number pops each time someone joins this group. */}
                                <motion.p
                                    key={group.members}
                                    initial={{ scale: 1.25 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 300, damping: 14 }}
                                    className={`origin-left font-display font-bold leading-none tabular-nums text-gold ${size.count}`}
                                >
                                    {group.members}
                                </motion.p>
                                <div className="h-3 overflow-hidden rounded-full bg-white/20">
                                    <div
                                        className="h-full rounded-full bg-gold transition-[width] duration-700"
                                        style={{ width: `${(group.members / most) * 100}%` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* How to join: needed, but not the main event. */}
                <section className="flex w-[560px] shrink-0 flex-col justify-center gap-6 rounded-[40px] bg-white p-8 text-ink shadow-raised">
                    {join?.url ? (
                        <>
                            {join.wifiQr ? (
                                <>
                                    {join.pin && join.site && (
                                        <div className="overflow-hidden rounded-3xl bg-royal px-5 py-5 text-center text-white">
                                            <p className="text-[26px] font-bold uppercase tracking-[0.2em] text-gold">
                                                {strings.gamePin}
                                            </p>
                                            <p className="whitespace-nowrap font-display text-[92px] font-bold leading-[1.15] tracking-[0.04em] tabular-nums text-white">
                                                {formatGamePin(join.pin)}
                                            </p>
                                            <p className="text-[26px] text-white/80">
                                                {strings.gamePinAt(join.site)}
                                            </p>
                                        </div>
                                    )}
                                    {/* Two codes, in order: a phone must be on the Wi-Fi first. */}
                                    <ol className="grid grid-cols-2 gap-4 text-center">
                                        {[
                                            { title: strings.wifiStep, value: join.wifiQr },
                                            { title: strings.openStep, value: join.url },
                                        ].map((step, index) => (
                                            <li
                                                key={step.title}
                                                className="flex flex-col items-center gap-2"
                                            >
                                                <p className="text-[26px] font-bold">
                                                    {index + 1}. {step.title}
                                                </p>
                                                <QrCode
                                                    value={step.value}
                                                    size={230}
                                                    label={step.title}
                                                />
                                            </li>
                                        ))}
                                    </ol>
                                    <p className="break-all text-center text-[24px] font-bold text-royal">
                                        {join.url}
                                    </p>
                                </>
                            ) : join.pin && join.site ? (
                                <>
                                    <div className="overflow-hidden rounded-3xl bg-royal px-5 py-5 text-center text-white">
                                        <p className="text-[26px] font-bold uppercase tracking-[0.2em] text-gold">
                                            {strings.gamePin}
                                        </p>
                                        <p className="whitespace-nowrap font-display text-[92px] font-bold leading-[1.15] tracking-[0.04em] tabular-nums text-white">
                                            {formatGamePin(join.pin)}
                                        </p>
                                        <p className="text-[26px] text-white/80">
                                            {strings.gamePinAt(join.site)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        <QrCode value={join.url} size={190} />
                                        <div className="min-w-0 space-y-2">
                                            <p className="text-[26px] text-mist">
                                                {strings.orScan}
                                            </p>
                                            <p className="break-all text-[22px] font-bold text-royal">
                                                {join.url}
                                            </p>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="flex flex-col items-center gap-4 text-center">
                                    <QrCode value={join.url} size={340} />
                                    <p className="text-[28px] text-mist">{strings.scanOrType}</p>
                                    <p className="break-all text-[34px] font-bold text-royal">
                                        {join.url}
                                    </p>
                                </div>
                            )}
                            {/* Only while online joining is on: for people who are not in the room. */}
                            {join.onlineUrl && (
                                <div className="flex items-center gap-5 rounded-3xl bg-royal/10 p-4">
                                    <QrCode
                                        value={join.onlineUrl}
                                        size={150}
                                        label={strings.onlineStep}
                                    />
                                    <p className="min-w-0 text-[26px] font-bold leading-tight text-royal">
                                        {strings.onlineStep}
                                    </p>
                                </div>
                            )}
                            <p className="flex items-center justify-center gap-3 border-t border-ink/10 pt-5 text-[26px] text-mist">
                                <WifiIcon />
                                {join.wifiName ? strings.joinWifi(join.wifiName) : strings.sameWifi}
                            </p>
                        </>
                    ) : (
                        <p className="text-center text-[36px]">{strings.noAddress}</p>
                    )}
                </section>
            </div>
        </div>
    );
}
