// Shrinks a picture in the browser before it is uploaded (spec §2.2, §6.3).

export const IMAGE_LIMITS = { longestPx: 1280, bytes: 1_048_576 } as const;

// Tried in turn until the picture is small enough, then again at three quarters of the size.
const QUALITIES = [0.85, 0.7, 0.55];
const SMALLEST_PX = 320;

/** The size to draw at: the same shape, longest side no more than `longest`, never larger. */
export function fitWithin(width: number, height: number, longest: number) {
    const scale = Math.min(1, longest / Math.max(width, height));
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}

type Encode = (width: number, height: number, quality: number) => Promise<Blob | null>;

/** The best version that fits the limit, or null if none can be made. */
export async function encodeUnderLimit(
    width: number,
    height: number,
    encode: Encode,
): Promise<Blob | null> {
    for (let px: number = IMAGE_LIMITS.longestPx; px >= SMALLEST_PX; px = Math.floor(px * 0.75)) {
        const size = fitWithin(width, height, px);
        for (const quality of QUALITIES) {
            const blob = await encode(size.width, size.height, quality);
            if (!blob) return null;
            if (blob.size <= IMAGE_LIMITS.bytes) return blob;
        }
    }
    return null;
}

/**
 * A JPEG copy that fits the limits, or null if the browser can't read the file. Always a new
 * copy, even of a small picture: that leaves behind what a camera records, such as the place.
 */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
    const url = URL.createObjectURL(file);
    try {
        // An <img> turns a phone photo the right way up by itself.
        const image = new Image();
        image.src = url;
        await image.decode();

        const canvas = document.createElement("canvas");
        // JPEG, because iOS 15 can't write WebP.
        return await encodeUnderLimit(
            image.naturalWidth,
            image.naturalHeight,
            (width, height, quality) => {
                canvas.width = width;
                canvas.height = height;
                const context = canvas.getContext("2d");
                if (!context) return Promise.resolve(null);
                // JPEG has no transparency, and would turn it black.
                context.fillStyle = "#fff";
                context.fillRect(0, 0, width, height);
                context.drawImage(image, 0, 0, width, height);
                return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
            },
        );
    } catch {
        return null;
    } finally {
        URL.revokeObjectURL(url);
    }
}
