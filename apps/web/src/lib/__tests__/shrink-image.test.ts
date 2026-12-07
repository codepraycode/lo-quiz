import { describe, expect, test } from "bun:test";
import { encodeUnderLimit, fitWithin, IMAGE_LIMITS } from "../shrink-image";

describe("shrinking a picture", () => {
    test("brings the longest side down to the limit, keeping the shape", () => {
        expect(fitWithin(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
        expect(fitWithin(3000, 4000, 1280)).toEqual({ width: 960, height: 1280 });
    });

    test("never makes a picture larger, or a side disappear", () => {
        expect(fitWithin(640, 480, 1280)).toEqual({ width: 640, height: 480 });
        expect(fitWithin(5000, 1, 1280)).toEqual({ width: 1280, height: 1 });
    });

    /** Pretends each pixel takes `perPixel` bytes at full quality. */
    const camera = (perPixel: number) => {
        const tried: [number, number][] = [];
        const encode = async (width: number, height: number, quality: number) => {
            tried.push([width, quality]);
            return new Blob([new Uint8Array(Math.round(width * height * quality * perPixel))]);
        };
        return { tried, encode };
    };

    test("takes the first version that fits", async () => {
        const { tried, encode } = camera(0.5);
        const blob = await encodeUnderLimit(4000, 3000, encode);

        expect(blob?.size).toBeLessThanOrEqual(IMAGE_LIMITS.bytes);
        expect(tried).toEqual([[1280, 0.85]]);
    });

    test("lowers the quality, then the size, until it fits", async () => {
        const { tried, encode } = camera(2);
        const blob = await encodeUnderLimit(4000, 3000, encode);

        expect(blob?.size).toBeLessThanOrEqual(IMAGE_LIMITS.bytes);
        expect(tried).toEqual([
            [1280, 0.85],
            [1280, 0.7],
            [1280, 0.55],
            [960, 0.85],
            [960, 0.7],
        ]);
    });

    test("gives up rather than send one that is too big", async () => {
        // Only the size is looked at, so no need to make bytes that large.
        const huge = async () => ({ size: IMAGE_LIMITS.bytes + 1 }) as Blob;
        expect(await encodeUnderLimit(4000, 3000, huge)).toBeNull();
        expect(await encodeUnderLimit(4000, 3000, async () => null)).toBeNull();
    });
});
