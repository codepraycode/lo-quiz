import { useMemo } from "react";
import { encode } from "uqr";

/** A QR code drawn as one SVG path, dark on white so phone cameras read it easily. */
export function QrCode({
    value,
    size,
    label = value,
}: {
    value: string;
    size: number;
    /** Read aloud instead of the value, which may hold a password. */
    label?: string;
}) {
    const { modules, path } = useMemo(() => {
        const qr = encode(value, { border: 2 });
        const squares = qr.data.flatMap((row, y) =>
            row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")),
        );
        return { modules: qr.size, path: squares.join("") };
    }, [value]);

    return (
        <svg
            width={size}
            height={size}
            viewBox={`0 0 ${modules} ${modules}`}
            shapeRendering="crispEdges"
            className="rounded-3xl bg-white"
            role="img"
            aria-label={label}
        >
            <path d={path} className="fill-night" />
        </svg>
    );
}
