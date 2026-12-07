/** "Lo! Quiz". Size it with `className` (a text size); the gold mark carries the brand. */
export function Wordmark({ className = "" }: { className?: string }) {
    return (
        <span
            className={`shrink-0 whitespace-nowrap font-display font-bold tracking-tight ${className}`}
        >
            Lo<span className="text-gold">!</span> Quiz
        </span>
    );
}
