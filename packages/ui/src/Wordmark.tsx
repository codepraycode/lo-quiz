/**
 * "Lo! Quiz". Size it with `className` (a text size). It takes the colour of its surroundings,
 * and the gold "!" is the brand mark.
 */
export function Wordmark({ className = "" }: { className?: string }) {
    return (
        <span
            className={`shrink-0 whitespace-nowrap font-display font-bold tracking-tight ${className}`}
        >
            Lo<span className="text-gold">!</span> Quiz
        </span>
    );
}
