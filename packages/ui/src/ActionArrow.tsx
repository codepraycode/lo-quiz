/**
 * The round arrow at the end of an `ACTION_CARD`. It is a picture only: the card around it is
 * the link. It fills with royal blue and slides right when the card is hovered or focused.
 */
export function ActionArrow() {
    return (
        <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-royal/10 text-royal transition duration-150 group-hover:bg-royal group-hover:text-white group-focus-visible:bg-royal group-focus-visible:text-white"
        >
            <svg
                aria-hidden="true"
                focusable="false"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition duration-150 group-hover:translate-x-0.5"
            >
                <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
        </span>
    );
}
