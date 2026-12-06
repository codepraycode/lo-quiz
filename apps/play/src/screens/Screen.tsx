/** Placeholder layout until the real screens are built. */
export function Screen({ title, status }: { title: string; status?: string }) {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
            <h1 className="font-display text-4xl font-bold">
                Lo<span className="text-gold">!</span> Quiz
            </h1>
            <p className="text-lg">{title}</p>
            {status && <p className="text-sm opacity-70">{status}</p>}
        </main>
    );
}
