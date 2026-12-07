// GET /api/join/status (spec §6.4). Public.
import { joinStatus } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";

export async function GET() {
    try {
        return Response.json(await joinStatus(liveStore), {
            // Every phone in a hall asks every 5 s: a shared cache answers most of them.
            headers: { "Cache-Control": "public, max-age=0, s-maxage=3" },
        });
    } catch (error) {
        console.error("Telling the join page what is live failed:", error);
        return new Response("The cloud had a problem.", { status: 500 });
    }
}
