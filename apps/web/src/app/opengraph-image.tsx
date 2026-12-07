import { SHARE_ALT, SHARE_SIZE, shareImage } from "@/lib/share-image";

// Facebook, WhatsApp, LinkedIn, Slack and the rest read this one. Next puts it in the page's tags.
export const alt = SHARE_ALT;
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default shareImage;
