import { statusName } from "@/lib/exercises";

// One look for each stage of an exercise's life, so a long list can be read at a glance.
const TONES: Record<string, string> = {
    draft: "border-ink/15 bg-sand text-mist",
    collecting: "border-gold/50 bg-gold/15 text-goldink",
    ready: "border-leaf/40 bg-leaf/10 text-leafink",
    played: "border-royal/30 bg-royal/10 text-royal",
    archived: "border-ink/10 bg-ink/[0.04] text-mist/70",
};

export function StatusTag({ status }: { status: string }) {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONES[status] ?? TONES.draft}`}
        >
            {statusName(status as Parameters<typeof statusName>[0])}
        </span>
    );
}
