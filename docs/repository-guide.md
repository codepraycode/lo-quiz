# Lo! Quiz — Repository guide

[TOC]

> **For:** new contributors. Ten minutes here saves an evening of guessing.
> **Code:** <https://github.com/codepraycode/lo-quiz>
> **To get it running:** [Quick start](https://github.com/codepraycode/lo-quiz#quick-start)

---

## 1. What we're building

A live group quiz for Sunday School. A laptop runs the game on the room's Wi-Fi, students answer on their phones, and the TV shows the questions and group standings. A cloud app handles questions, devices and results.

```mermaid
flowchart LR
    phones["Phones<br/>/"] <--> console
    tv["TV<br/>/tv"] <--> console
    host["Host<br/>/host"] <--> console
    console["Console<br/>on a laptop"] <-- "exercise down,<br/>results up" --> web["Cloud app<br/>Next.js"]
    web <--> db[("Supabase")]
```

The one idea to hold on to: **the game runs on the laptop.** The internet is used before and after a game, never during it.

---

## 2. Where things stand

The plan is in [Milestones](https://github.com/codepraycode/lo-quiz/blob/main/docs/milestones.md); what has changed is in the [Changelog](https://github.com/codepraycode/lo-quiz/blob/main/CHANGELOG.md).

The skeleton is in place. Most of the product is still to be built, which means there is plenty to pick up.

| Area | Works today | Not built yet |
|---|---|---|
| Shared rules | Phone and name checks, scoring, rounding, ranking, question rules, session settings, group assignment, exercise package, protocol version, colours | Game and API message formats |
| Console | Web server, `/health`, Socket.IO handshake, single-file executable, the complete game engine, exercise files, player, TV and host channels, host PIN, saving and recovering a game | Cloud bridge |
| Game screens | The player screens, TV screens and host dashboard | TV sounds and animations, results upload status |
| Cloud app | Home page, admin sign-in | Admin dashboard pages, `/join`, `/submit`, laptop API |
| Database | All tables, access rules, sample data, access tests | |
| Tooling | CI, release workflow, git hooks, setup scripts | |

---

## 3. A map of the repository

One repository, several apps, using **Bun workspaces**.

```
lo-quiz/
├── apps/
│   ├── console/        The laptop program (Bun + Socket.IO)
│   │   └── src/
│   │       ├── main.ts       starts it in development
│   │       ├── start.ts      reads config, listens on the port
│   │       ├── server.ts     HTTP routes and Socket.IO channels
│   │       └── config.ts     environment variables
│   ├── play/           Game screens (React + Vite)
│   │   └── src/
│   │       ├── main.tsx          picks the screen from the URL
│   │       ├── screens/          Player, Tv, Host
│   │       ├── player/           what a phone shows, screen by screen
│   │       ├── tv/               what the TV shows, screen by screen
│   │       ├── host/             the game dashboard
│   │       ├── components/       pieces used by more than one screen
│   │       ├── useChannel.ts     talks to the console
│   │       └── strings.ts        all on-screen text
│   └── web/            Cloud app (Next.js)
│       └── src/
│           ├── app/                      pages (App Router)
│           ├── proxy.ts                  renews sign-ins, turns visitors away
│           ├── lib/admin.ts              the check every admin page makes
│           └── lib/database.types.ts     generated, never edit by hand
├── packages/
│   ├── shared/src/     Rules used by more than one app
│   └── ui/src/         React pieces both apps draw: answer options, the TV question
├── supabase/
│   ├── migrations/     SQL: the only way the database changes
│   ├── tests/          who can read what
│   ├── seed.sql        sample data
│   └── config.toml
├── scripts/            Chores (setup, dev, database, builds)
├── .githooks/          Checks that run when you commit and push
├── .github/workflows/  CI and releases
├── release/            "How to start" guide shipped to hosts
└── docs/               The team documents
```

### Which port is which

| Address | What |
|---|---|
| `localhost:3000` | Cloud app |
| `localhost:4747` | Console |
| `localhost:5173` | Game screens while developing. **Open this one**, not 4747 |

In a release there is no 5173: the screens are packed inside the console program.

---

## 4. "Where do I put this?"

| I want to… | Go to |
|---|---|
| Change a game rule (scoring, ranking, phone, name) | `packages/shared/src/` |
| Change what a phone, the TV or the host sees | `apps/play/src/screens/` |
| Change on-screen wording | `apps/play/src/strings.ts` |
| Change how the laptop and screens talk | `packages/shared/src/protocol.ts` and `apps/console/src/server.ts` |
| Add a cloud page | `apps/web/src/app/` |
| Change the database | `supabase/migrations/` (a **new** file) |
| Change a colour or font | `packages/shared/src/tokens.ts` |
| Change how a question looks on the TV or its preview | `packages/ui/src/` |
| Add a chore | `scripts/`, then a line in the root `package.json` |

**If two apps need it, it belongs in a package:** rules in `shared`, things on screen in `ui`. Never copy a rule into an app.

---

## 5. How common changes go

### A game rule
1. Read the rule in the [Technical specification](https://hackmd.io/@codepraycode/HJA__Hme7x) §2.
2. Change it in `packages/shared/src/`. A new file also needs a line in `index.ts`.
3. Add or update its test in `packages/shared/src/__tests__/`.
4. `bun run test`

A rule change needs the project lead's agreement first.

### A message between console and screens
1. Update the schema in `shared`.
2. Raise `PROTOCOL_VERSION` in `protocol.ts` when an existing format changes.
3. Update the console and the screens.
4. Update the Technical specification §4 in the same pull request.

### The database
Use **your own** Supabase project, never the team's.

```bash
bun run db:new add_something   # creates an empty migration
# write the SQL
bun run db:push                # apply it to your project
bun run db:types               # regenerate the TypeScript types
```

Commit the migration and the new types together.

> **A new table must turn on row level security**, with its own grants and admin policy. Copy the pattern at the end of the first migration. CI fails if a table has no row level security.

---

## 6. Rules of the game that shape the code

Breaking one of these is a bug, even if every test passes.

1. The room sees **groups only**. Never an individual's name with a score.
2. A group's score for a question is correct answers ÷ eligible members.
3. Ties share a place with no skipped numbers: 1, 2, 2, 3.
4. The **console decides** scores, timing and correctness. Screens only show what they're told.
5. Nothing changes while a question is open.
6. **No network calls** in the game loop.
7. Nothing about a student is carried to another session.
8. Phones never get the correct answer before the reveal.

---

## 7. How we work

1. Take a task from [Ready now](https://github.com/codepraycode/lo-quiz/blob/main/docs/milestones.md#ready-now), open a GitHub issue with its ID and say "I'll take this".
2. Branch from `main`: `feat/lobby-counts`, `fix/phone-format`.
3. Make one small change, with tests.
4. `bun run check` (types, lint, tests). Add a changelog line if users or hosts would notice.
5. Commit like this: `fix(shared): keep leading zero in phone numbers`
6. Open a pull request with "Closes #12". Add a screenshot for anything visual.

| Convention | Detail |
|---|---|
| Indentation | 4 spaces. `bun run format` fixes it |
| Tests | In a `__tests__/` folder next to the code |
| TypeScript | Strict. No `any` without a comment saying why |
| Input | Validate with Zod wherever data comes in |
| Chores | Bash scripts, run through `bun run`. Windows: use Git Bash |
| New dependency | Ask first and say why |
| AI assistants | Welcome. **No AI attribution** anywhere. Git hooks check commit messages |

### Commands you'll use

| Command | What it does |
|---|---|
| `bun run setup` | First-time setup. Also turns on the git hooks |
| `bun run dev` | Starts everything |
| `bun run check` | Run before every pull request |
| `bun run format` | Fixes formatting |
| `bun run build:console` | Builds the laptop program for your computer |
| `bun run clean` | Removes build output |

---

## 8. Traps that will cost you time

| Trap | Why |
|---|---|
| Upgrading Tailwind to v4 | We stay on 3.4. Version 4 drops the older phones we support (iOS 15) |
| Removing the Vite build target or the `browserslist` entry | Same reason: older phones would get a blank page |
| Adding heavy packages to `apps/play` | The player's first load must stay under 150 KB. The build fails above it |
| Newer browser APIs on the player screen | It must run on Android 8 / Chrome and iOS 15 / Safari |
| Editing an applied migration | Add a new one instead |
| Editing tables in the Supabase dashboard | The change won't exist for anyone else |
| Committing `.env` files or keys | The repository is **public** |
| Putting the secret key in client code | It bypasses every access rule |

---

## 9. Where to read more

Read in this order, and only as far as your task needs.

| Document | Read it for |
|---|---|
| [Project brief](https://hackmd.io/@codepraycode/B17DcrQemg) | What and why |
| [System architecture](https://hackmd.io/@codepraycode/rkVJjH7lQx) | How the parts fit. The diagrams matter most |
| [Domain model](https://hackmd.io/@codepraycode/r1rzoHml7e) | The names we use in code |
| [Technical specification](https://hackmd.io/@codepraycode/HJA__Hme7x) | Exact rules, messages and API. Look things up here |
| [Database diagram](https://hackmd.io/@codepraycode/SkJDsB7g7l) | Tables and keys |
| [Stack decisions](https://github.com/codepraycode/lo-quiz/blob/main/docs/stack-decisions.md) | Why each tool was chosen |
| [Project setup](https://github.com/codepraycode/lo-quiz/blob/main/docs/project-setup.md) | Setup details, releases, troubleshooting |

**Stuck for more than half an hour? Ask in the issue or the team chat.** It isn't a failure, and it often shows where this guide needs fixing.
