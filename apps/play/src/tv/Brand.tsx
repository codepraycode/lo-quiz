// Lo! Quiz is the product; RCCG and YAYA are its hosts, so their logos sit smaller.
import rccg from "@lo-quiz/ui/brand/rccg.png";
import yaya from "@lo-quiz/ui/brand/yaya.png";

export function Wordmark({ className }: { className: string }) {
    return (
        <p className={`shrink-0 whitespace-nowrap font-display font-bold ${className}`}>
            Lo<span className="text-gold">!</span> Quiz
        </p>
    );
}

export function HostLogos() {
    return (
        <div className="flex shrink-0 items-center gap-6">
            <img src={rccg} alt="RCCG" className="h-28 w-28" />
            {/* A tall crest: a little more height balances it with the round seal. */}
            <img src={yaya} alt="YAYA" className="h-32 w-auto" />
        </div>
    );
}
