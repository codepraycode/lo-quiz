import Link from "next/link";

export default function HomePage() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
            <h1 className="font-display text-4xl font-bold">
                Lo<span className="text-gold">!</span> Quiz
            </h1>
            <p>A live group quiz for the RCCG YAYA Sunday School.</p>
            <Link href="/join" className="rounded-lg bg-gold px-6 py-3 font-bold text-night">
                Join a quiz
            </Link>
        </main>
    );
}
