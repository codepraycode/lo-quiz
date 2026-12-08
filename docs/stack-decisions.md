# Lo! Quiz — stack decisions

One short entry per decision: the choice, why, and what we passed on. Started and completed 6 December 2026.

## Aspects

| Local (laptop) | Cloud | Shared / glue |
| --- | --- | --- |
| Game engine | Admin dashboard | Shared rules |
| Game dashboard | Public join page | Local ↔ cloud bridge |
| TV screen | Question submission | Packaging and distribution |
| Player screen | Cloud backend (data, auth, API) | |

## Stack at a glance

| Layer | Choice |
| --- | --- |
| Language | TypeScript everywhere |
| Local runtime | Bun, compiled to a single executable per OS |
| Live messaging | Socket.IO |
| Local storage | SQLite |
| Local screens | React + Vite (player, TV, host), Tailwind CSS + shadcn/ui, Motion on the TV |
| Cloud app | Next.js (App Router) on Vercel |
| Cloud data | Supabase (Postgres, Auth, Storage) |
| Validation | Zod (shared) |
| Repository | One monorepo with Bun workspaces and a shared package |
| Distribution | GitHub Releases, built automatically by GitHub Actions |

## 1. Game engine (local) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Language and runtime | TypeScript on Bun, compiled to a single executable | One language with the cloud side (rules shared); single-file build for any laptop with nothing installed |
| Live messaging | Socket.IO | Automatic reconnection, acknowledgements, rooms, fallback transport; suits flaky phones |
| Game logic | Hand-written state machine (state + action → new state) | Easy to read and test; learner-friendly |
| Local persistence | SQLite | Reliable, crash-safe, built into Bun |

Passed on: Node.js (clunkier single-file packaging), Go (second language, rules written twice), Electron/Tauri shell (heavier), plain WebSockets, XState, JSON log file.

## 2. Game dashboard (local) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| UI framework | React with Vite | Biggest ecosystem, most transferable skill for volunteers, pairs with the Next.js cloud side |
| App structure | One app, three routes (`/` player, `/tv`, `/host`), each loaded separately | Shared components and connection code, one build; phones only download the player part |
| Styling and components | Tailwind CSS + shadcn/ui | Fast, consistent, accessible; same toolkit serves the cloud dashboard |
| Access | Host PIN set at game start | Host can control from their phone; students on the Wi-Fi are locked out |

Passed on: Svelte, Vue, Preact, three separate apps, plain CSS, MUI/Mantine, laptop-only access.

*7 Dec 2026:* the game screens start with plain Tailwind and a few small components of our own. shadcn/ui waits until a screen needs more than buttons, fields and lists.

## 3. TV screen (local) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Screen fit | Fixed 1920×1080 stage, scaled to fit | Looks identical on any TV or projector; designed like a slide |
| Animation | CSS transitions + Motion (React animation library) for the reveal | Polished reveal and countdown with little code; loaded on the TV only |
| Charts | Hand-built bars (HTML/SVG) | Exact Lo! Quiz look, tiny, easy to animate |
| Fonts | Bricolage Grotesque and Inter bundled (Fontsource) | Must work with no internet |
| Sound | Subtle countdown ticks and a reveal chime, off by default, toggled on the dashboard | Energy when wanted, silence when not |
| Hall setup | Extended display (TV on HDMI, dashboard on the laptop screen) as standard; fullscreen button; screen kept awake | Hidden answers and controls stay off the TV |

Passed on: responsive layout, CSS-only animation, Recharts, fonts from Google, no sound, mirrored display as the standard.

## 4. Player screen (local) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Page weight | Under 150 KB on first load (React, Socket.IO client and player code only) | Fast joins on low-end phones and busy Wi-Fi |
| Answering | One tap is final, with clear "Locked in" feedback and a short vibration on Android | Matches "first answer counts"; fast under a countdown |
| Staying ready | Screen kept awake during the game (Wake Lock, where supported); automatic reconnection with a "Reconnecting…" banner | Phones don't sleep or silently drop out between questions |
| Delivery | Plain web page, no PWA or offline caching | Always the version that matches that day's laptop |
| Supported phones | See "Minimum device requirements" in `architecture.md`; build target set explicitly to Chrome 87 / Safari 15 / iOS 15 (Vite's default would exclude iOS 15) | Covers the phones youths actually carry, with a clear message for the rest |
| Language | English only for v1; all text kept in one file | Simple now, easy to translate later |

Passed on: no size budget, tap-then-confirm, default sleep behaviour, PWA, supporting every old browser, multiple languages now.

## 5. Admin dashboard (cloud) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router) | Native fit for Vercel and Supabase; pages and server code in one project; most valuable for volunteers to learn |
| App structure | One cloud app holding the admin dashboard, public join page, question submission pages and the API the laptops call (route groups) | One deploy, one login system, shared code; right size for a one-person team |
| Data access | Server-first: data loaded on the server, changes through server actions; Supabase row-level security as a backstop | Secrets never reach the browser; less client code; fast on phones |
| UI building blocks | Tailwind + shadcn/ui (same as local), TanStack Table for lists, dnd-kit for reordering questions | One toolkit everywhere; accessible, solid libraries |
| PDF transcripts | @react-pdf/renderer on the server; CSV for spreadsheets | Real branded PDFs from React components; runs on Vercel's free plan |
| Forms | React Hook Form + Zod, reusing the shared validation rules | Smooth, live-previewed question editor; same rules on laptop and server |

Passed on: React Router v7 framework mode, Vite SPA with a separate API, separate cloud apps, browser-first data access, dashboard templates, print-to-PDF, headless Chrome, plain server-action forms.

## 6. Public join page (cloud) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Live status | The page checks the cloud app every 5 seconds | Simple and cheap; nothing in the database is exposed directly |
| Church Wi-Fi detection | Best-effort check of the laptop; Join button always shown, with a Wi-Fi hint if the check fails | Never strands a student; browser restrictions can't break joining |
| Web address | Free Vercel address now (e.g. `loquiz.vercel.app/join`); custom domain optional later | Free and works today |
| Online joining (changed 8 Dec 2026, was ngrok) | Cloudflare quick tunnel: `cloudflared` shipped in the console's zip, turned on with one button | No account, token or terminal for the host; its Apache-2.0 licence allows shipping it; no uptime promise, acceptable as the room plays over Wi-Fi |
| What's public | Only a live quiz's title, Wi-Fi name and join links | No names, numbers or scores; Wi-Fi password stays in the room |

Passed on: Supabase Realtime push, strict Wi-Fi detection, custom domain now, ngrok (an account on every laptop), opening a router port (fails on mobile networks, unencrypted).

## 7. Question submission (cloud) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Access | Secret link per exercise + name and phone number; no account; admin can change the link | Zero friction for teachers; admin review catches nonsense |
| Editing | Teachers edit their own pending questions from the same browser; admins can edit anything | Safe without accounts (unverified phone lookup would let anyone change others' questions) |
| Spam protection | Cut-off date, 50 questions per teacher per exercise, throttling, changeable link, admin approval; Cloudflare Turnstile bot check ready to switch on if spam appears | Invisible to honest teachers |
| Images | Shrunk on the phone (about 1280 px, under 1 MB) before uploading to Supabase Storage | Fast on mobile data; stays within the free plan's storage |
| Drafts | Auto-saved on the phone while typing | No retyping after a network drop |
| Input | One question at a time, with "Add another" | Simple on a phone; each question validated as written |
| Notifications | None; teachers see status on revisiting; admins see a "new submissions" count | Free and simple |

Passed on: teacher accounts, phone-number lookup for editing, no editing, bot check from day one, uploading images as-is, no drafts, bulk paste or upload, WhatsApp or email alerts.

## 8. Cloud backend (cloud) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Platform | Supabase (Postgres, Auth, Storage) | Known well by the lead; real Postgres; generous free plan; row-level security built in |
| Admin login | Email + password, invite-only (public sign-ups off) | Familiar; works anywhere |
| Database code | SQL migrations with the Supabase CLI + generated TypeScript types + supabase-js | One source of truth; matches Supabase's docs for learners |
| Laptop API | Next.js route handlers in the cloud app | Same codebase, deploy and shared rules |
| Environments | One project on supabase.com for now, deployed from GitHub; contributors use their own free project. A separate development project may come later | Simplest to maintain; free; no Docker needed on anyone's laptop |
| Backups | Not a priority. No scheduled backups; the admin dashboard offers a manual data export for admins who want one (low priority, later) | Each exercise stands alone and transcripts are downloadable |
| Security model | Row-level security on every table; admins only; public pages and the laptop API go through the Next.js server with a server-only secret key; laptops use a revocable device credential stored as a hash | Phone numbers and results stay private |

Passed on: local Supabase in Docker (too heavy for modest laptops), Neon + Auth.js + Vercel Blob, Firebase, magic links, Google sign-in, Drizzle, Prisma, Supabase Edge Functions, a staging project, scheduled backup jobs, Supabase Pro.

Known limits accepted: free Supabase projects pause after a week idle (the lead resumes them); the free plan has no automatic backups.

## 9. Shared rules (glue) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Code organisation | One monorepo: local app, cloud app and a shared package side by side | A rule changes once and both apps see it; one place for issues and pull requests |
| Monorepo tooling | Bun workspaces only | Already part of the runtime; nothing extra to learn; Vercel supports it |
| Validation | Zod everywhere; Zod Mini on the player screen if the 150 KB budget gets tight | One library, popular, good error messages |
| Compatibility | Versioned message formats; mismatches refused with a clear "update the console" message | Old laptops can't upload results in the wrong shape |
| Correctness | Every rule covered by tests (empty groups, late joiners, ties, rounding edges, hidden-answer mode); no rule change without tests; the cloud re-checks uploaded scores with the same rules | Scores are the heart of the product; tests double as documentation |
| Shared look | Design tokens (colours, fonts, spacing) in the shared package, used by Tailwind in both apps | Change once, changes everywhere |

Shared package holds: scoring, totals, rounding (0.00), dense ranking (1, 2, 2, 3), individual percentages, auto group assignment, phone and name validation, question rules, message formats (laptop ↔ screens, laptop ↔ cloud), constants, design tokens.

Passed on: separate repositories with a published package, copying rules into each app, Turborepo/Nx, Valibot, unversioned formats, testing as we go.

## 10. Local ↔ cloud bridge (glue) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Activation | Admin generates a one-time code on the dashboard (8 characters, valid 15 minutes) and types it into the laptop. Activation registers the actual device and checks it is eligible to run the game engine (see below) | Simple to build and explain; ties each credential to a real, capable machine |
| Credential storage | In the app's own data folder (inside its SQLite file), bound to the machine's identity | No native add-ons in the single-file build; revocation covers theft |
| Communication | Plain HTTPS requests from the laptop; the cloud only answers | Simple, retryable, fits Vercel |
| Exercise download | Any time beforehand, kept on the laptop; at start, if online, check for a newer version and offer a refresh | The day itself needs no internet |
| Results upload | At game end, retried automatically until confirmed (survives restarts, never duplicates); fallback: save the results as a file an admin can upload on the dashboard | Results always reach the cloud |
| Offline grace and revocation | An activated laptop may run an already-downloaded exercise without reaching the cloud for up to 7 days since its last check; uploads from a revoked laptop are rejected | The game survives an internet outage; revocation still bites |
| Live status | Best effort every 5 seconds while a session is live; the join page shows the last known state if the internet drops | The game is never affected |

### Device registration and eligibility check

At activation the console inspects the laptop and sends a device profile with the code. The cloud records it, and the admin dashboard shows it for each device.

- **Recorded:** device name (from the laptop, editable by the admin), operating system and version, architecture, CPU model and cores, total memory, free disk space, console version, and a machine fingerprint (a hash of the operating system's machine ID: Windows MachineGuid, macOS hardware UUID, Linux machine-id). The raw machine ID never leaves the laptop.
- **Eligibility (activation refused, with the reason shown, if any fails):** 64-bit Windows 10+, macOS 12+ or 64-bit Linux; at least 4 GB memory; at least 1 GB free disk; at least 2 CPU cores.
- **Warnings (activation allowed, warning shown):** below the recommended 8 GB memory or 2 GB free disk.
- **Bound to the machine:** the credential only works alongside the same fingerprint, so copying the data folder to another laptop does not carry the activation.
- **Every start:** a quick pre-flight check (free memory and disk, network connected, game port available) with plain-language warnings on the game dashboard.

Passed on: TV-style pairing with admin approval, the operating system keychain, a persistent live connection, downloading only at start, upload retry without a file fallback, checking in at every start.

## 11. Packaging and distribution (glue) — decided 6 Dec 2026

| Decision | Choice | Why |
| --- | --- | --- |
| Targets | Windows 64-bit, macOS (Apple Silicon and Intel), Linux 64-bit, all cross-compiled from one machine | Covers practically every volunteer's laptop |
| Hosting | GitHub Releases (public open-source repo); the admin dashboard's Download button picks the right file | Free, made for this, no size limits worth worrying about |
| Release process | Automatic: tagging a version runs GitHub Actions to test, build all four files and publish the release | Repeatable; no single laptop is a point of failure |
| Format | A zip per OS: the program plus a one-page "How to start" guide | Keeps permissions on Mac and Linux; instructions where they're needed |
| Code signing | Unsigned for now; the guide and download page explain "More info → Run anyway" (Windows) and "Open anyway" (Mac); report any antivirus false positive | Signing costs money every year; not worth it for a hobby project yet |
| Updates | Checked on start: the game dashboard shows "Update available" with a link; the cloud refuses consoles older than a minimum supported version with a clear message | Simple and safe; never changes the program mid-event |
| Running it | A small console window ("Lo! Quiz is running. Keep this window open.") that opens the game dashboard in the browser | No native components in the single-file build |

"How to start" guide must lead with: allow **Private networks** when Windows Firewall asks on first run (otherwise phones can't reach the laptop). App data (activation, downloaded exercises, saved game progress) lives in the OS's app-data folder, so replacing the program keeps the activation.

Passed on: Windows only, Supabase Storage for downloads, manual builds, installers (.msi/.dmg), paid code signing, auto-update, tray icon or app window.

## Status

All eleven aspects decided on 6 December 2026. Next: technical specification, AI instructions and project setup.