// The start of every request a laptop in good standing makes. Server code only.
import { send } from "./api";
import { CONSOLE_VERSIONS } from "./console-versions";
import { authoriseDevice } from "./device-auth";
import { findDevice } from "./find-device";

/** The response that refuses this request, or null to carry on. */
export async function refusalFor(request: Request): Promise<Response | null> {
    const caller = await authoriseDevice(request.headers, findDevice, CONSOLE_VERSIONS);
    return caller.ok ? null : send(caller.answer);
}
