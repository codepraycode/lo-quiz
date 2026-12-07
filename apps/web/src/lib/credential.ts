// Device credentials (spec §5.1). Server code only.
import { createHash, randomBytes } from "node:crypto";

export const newCredential = () => `lqd_${randomBytes(32).toString("base64url")}`;

/** What is stored of a credential. It is long and random, so a plain hash is enough. */
export const hashCredential = (credential: string) =>
    createHash("sha256").update(credential).digest("hex");
