// GET /api/join/pin/{pin} (spec §6.4). Public. The live quizzes with that game PIN.
import { joinByPin } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";

export async function GET(_request: Request, { params }: { params: Promise<{ pin: string }> }) {
    const { pin } = await params;
    try {
        const found = await joinByPin(liveStore, pin);
        if (!found) return Response.json({ code: "invalid_pin" }, { status: 400 });
        return Response.json(found, {
            // Every student in a hall may type the same PIN: a shared cache answers most of them.
            headers: { "Cache-Control": "public, max-age=0, s-maxage=3" },
        });
    } catch (error) {
        console.error("Looking up a game PIN failed:", error);
        return new Response("The cloud had a problem.", { status: 500 });
    }
}
