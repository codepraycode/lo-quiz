# Lo! Quiz — Project Setup

[TOC]

> **What this is:** how the code is laid out, how to get it running on your machine, and how we work together.
> **Read first:** the Project Brief (what and why), then System Architecture (how the parts fit). The Technical Specification is the reference you look things up in.
> **Status:** v1.2 · 6 Dec 2026

---

## 1. The repository at a glance

One GitHub repository, `lo-quiz`, holds everything. It is a small monorepo using **Bun workspaces**.

```
lo-quiz/
├── apps/
│   ├── console/      Game engine + local server (Bun, Socket.IO, SQLite)
│   ├── play/         Game screens: player /, TV /tv, host /host (React + Vite)
│   └── web/          Cloud: admin dashboard, /join, /submit, laptop API (Next.js)
├── packages/
│   ├── shared/       Rules used everywhere: scoring, ranking, phone & name checks,
│   │                 Zod schemas, message formats, design tokens
│   └── ui/           React pieces both apps draw: answer options and the TV question
├── supabase/
│   ├── migrations/   SQL migrations (the only way the database changes)
│   ├── seed.sql      Sample data for development
│   ├── tests/        Access (row level security) tests, run by CI
│   └── config.toml
├── docs/             Copies of the team docs (spec, architecture, domain model,
│                     ERD, stack decisions, this setup) so code and AI tools
│                     can read them. HackMD stays the place to read and discuss.
├── scripts/          Bash and TypeScript chores, run through `bun run`
├── .githooks/        commit-msg and pre-push checks (turned on by `bun run setup`)
├── release/          "How to start" guide shipped with the console
├── .claude/
│   └── settings.json Team Claude Code settings (turns off AI attribution)
├── .github/
│   └── workflows/    ci.yml (every PR) · release.yml (on version tag, or a rehearsal run by hand)
├── README.md         Short intro + link to these docs
├── CONTRIBUTING.md   The "how we work" part of this doc, for newcomers
├── CLAUDE.md         Instructions for AI assistants
└── package.json      Workspace root and shared scripts
```

**How the parts connect in development**

| Part | Runs at | Talks to |
|---|---|---|
| `apps/web` | `http://localhost:3000` | Your Supabase project |
| `apps/console` | `http://localhost:4747` | `apps/web` (laptop API), serves `apps/play` |
| `apps/play` (dev) | `http://localhost:5173` | Proxies Socket.IO to the console on 4747 |
| Supabase | `https://<project-ref>.supabase.co` | — |

In a real release, `apps/play` is built and **bundled inside the console executable**. The Vite dev server is only there to give fast reloads while you work.

---

## 2. What you need installed

| Tool | Version | Why |
|---|---|---|
| Git | any recent | Source control |
| Bun | latest 1.x | Package manager, test runner, runs the console |
| Node.js | current LTS | Next.js runs on Node (Vercel does too) |
| A supabase.com account | free plan | Hosts the database |
| A code editor | VS Code recommended | Install the Tailwind CSS and Biome extensions |

The Supabase CLI does not need a separate install. It runs through `bunx supabase`. Docker is **not** needed, except to run the database tests (`bun run db:test`).

On Windows, install Git for Windows and run the commands in **Git Bash**.

**Your laptop** should meet the console's own minimum (see System Architecture → Minimum device requirements).

**A phone** on the same Wi-Fi is handy for testing the player screen. Your laptop's browser at a narrow width covers most of it.

---

## 3. First-time setup

Follow the **Quick start** in the [README](../README.md#quick-start). It is the one place the steps are written, so they can't drift apart.

`apps/console/.env` works as shipped:

| Variable | Default | Meaning |
|---|---|---|
| `LOQUIZ_CLOUD_URL` | `http://localhost:3000`; in releases `https://loquiz-web.vercel.app` | Where the console finds the laptop API |
| `LOQUIZ_PORT` | `4747` | Port the console listens on. In a release, if it is taken by another program, the next free port is used and the dashboard warns |
| `LOQUIZ_NO_BROWSER` | unset | Set to anything to stop a release console opening the dashboard in a browser. For tests |
| `LOQUIZ_DATA_DIR` | `./.data` | Keeps dev data in the repo folder (ignored by Git), not in your real app-data folder |

The seed adds a branding row and one sample exercise. It creates **no account**: the repository is public, so a shared password would be public too.

### The team's Supabase project (maintainer)

For now there is **one** project, connected to this GitHub repository. Treat it as production.

| Setting | Where | Value |
|---|---|---|
| Working directory | Supabase → Project Settings → Integrations → GitHub | `.` |
| Deploy to production | Same page | On, production branch `main` |
| Allow new users to sign up | Authentication → Sign In / Providers | **Off** |
| Required status checks | GitHub → Settings → Branches → `main` | `check`, `database` |

- Merging to `main` applies new migrations to the project. The seed and Auth settings are **not** applied by GitHub.
- Only the maintainer holds this project's secret key. Contributors use their own free project.
- Before real student data goes in, think about adding a second project for development.

---

## 4. Everyday scripts

All run from the repository root.

| Script | What it does |
|---|---|
| `bun run setup` | First-time setup |
| `bun run dev` | Starts web, console and play together |
| `bun run dev:web` · `dev:console` · `dev:play` | Starts one part |
| `bun run test` | Runs all tests (`bun test`) |
| `bun run test:watch` | Re-runs tests as you save |
| `bun run release prepare\|tag <version>` | The maintainer's release steps (§7) |
| `bun run smoke-release <zip or program> [phones]` | Starts a built console, checks its screens and plays a game against it (§7) |
| `bun run load-test [phones]` | Plays a whole game with simulated phones (150 by default) against a console of its own, and fails if a question takes over 500 ms to reach a phone (§8). It uses its own data folder and port 4799 |
| `bun run typecheck` | TypeScript check across all workspaces |
| `bun run lint` | Biome lint and format check |
| `bun run format` | Biome formats your files |
| `bun run check` | typecheck + lint + test, the same as CI. **Run before opening a PR.** |
| `bun run db:push` | Apply new migrations to your project (`--dry-run` to preview) |
| `bun run db:reset` | **Deletes all data** and rebuilds your project (asks you to confirm) |
| `bun run db:new <name>` | Create a new empty migration file |
| `bun run db:types` | Regenerate database types after a migration |
| `bun run db:test` | Run `supabase/tests` on a throwaway local database (needs Docker) |
| `bun run admin:create` | Create a dashboard admin in your project |
| `bun run build:console` | Build the console executable for your own OS into `dist/` |
| `bun run clean` | Remove build output |

> **Small new choice:** formatting and linting use **Biome**: one fast tool, one config file, no plugin setup. Say if you'd rather have ESLint + Prettier.

---

## 5. Working on each part

### Shared rules (`packages/shared`)
Any rule that more than one app needs lives here and nowhere else: scoring, rounding to 0.00, dense ranking, Nigerian phone normalisation, name checks, Zod schemas and the versioned message formats. **Every rule here has tests.** Change a rule → change its test in the same PR.

### Shared screens (`packages/ui`)
The answer options and the open TV question, used by the game screens and by the cloud's question preview. Phones download parts of it, so keep it small and within the player screen's browser targets.

### Console (`apps/console`)
- The game engine is a **pure state machine**: given the current state, an action and the time, it returns the new state and events. It never reads the clock, the network or the disk itself, which is what makes it easy to test.
- The server around it (Socket.IO, SQLite, the cloud bridge) is kept thin.
- Changing a Socket.IO message? Update the schema in `shared`, bump the protocol version, and update the Technical Specification §4.

### Game screens (`apps/play`)
- One React app, three routes: `/` player, `/tv` TV, `/host` host.
- Keep the player screen light. It must work on Android 8 / Chrome and iOS 15 / Safari. The Vite build target is set on purpose; **don't remove it.**
- Test the player screen at 360 px wide.
- To test on a real phone: run `bun run dev`, connect the phone to the same Wi-Fi, and open `http://<your-laptop-IP>:5173`. On Windows, allow Bun through the firewall for **Private** networks when asked.

### Cloud (`apps/web`)
- Next.js App Router. Load data on the server, change data with server actions.
- Every table has row level security. The secret key is used only in server code, for the laptop API.
- Pages to know: `(admin)/…` dashboard, `/join`, `/submit/[token]`, and `/api/console/…`.

### Database (`supabase/`)
- The database changes **only** through migration files. Never edit tables in Studio and leave it there.
- Flow: `bun run db:new add_x` → write SQL → `bun run db:push` → `bun run db:types` → commit the migration and the regenerated types together.
- Never edit a migration that has been applied anywhere. Add a new one.
- Maintainer: `db:push` changes the live database before review. Use `--dry-run` first, or let the merge apply it.
- Maintainer: don't run `db:reset` once real results exist. There are no backups.
- CI builds a throwaway database from the migrations and runs `supabase/tests`.
- Migrations reach the team's project when the PR is merged to `main` (Supabase's GitHub integration).

---

## 6. How we work together

### Issues
- Work starts from a **GitHub Issue**. If you want to do something with no issue, open one first. A two-line issue is fine.
- Labels: `good first issue`, `bug`, `feature`, `docs`, plus the part it touches: `console`, `play`, `web`, `shared`, `db`.
- Comment "I'll take this" before you start, so two people don't do the same thing.

### Branches
- `main` is always working and protected. Nobody pushes to it directly.
- Branch from `main` with a short name: `feat/lobby-counts`, `fix/phone-format`, `docs/setup-typo`.

### Commits
Short, present tense, with a type in front ([Conventional Commits](https://www.conventionalcommits.org)):

```
feat(console): pause between questions
fix(shared): keep leading zero in phone numbers
docs: add troubleshooting for Docker on Windows
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.

### Pull requests
- Keep PRs small: one issue, one PR. Link it with "Closes #12".
- Run `bun run check` before opening.
- Add a changelog line under "Unreleased" for anything users or hosts would notice, and mark the task done in `docs/milestones.md`.
- For anything visual, add a screenshot (phone width for the player screen).
- The maintainer reviews every PR. Questions in review are normal, not criticism.
- Merged with **squash**, so the PR title becomes the commit on `main`. Write it like a commit message.
- Vercel posts a preview link on PRs that touch `apps/web`.

### AI assistants
You're welcome to use Claude or any other assistant. `CLAUDE.md` at the root tells it the rules of this project. You are still responsible for code you submit. Read it, run it, and be able to explain it.

**No AI attribution, anywhere.** Commits, PRs, issues, code comments and docs carry no `Co-Authored-By: Claude`, no `noreply@anthropic.com`, no "Generated with Claude Code", no session links and no 🤖 footers. The person who submits the work is its author. Remove any such line before you commit or open a PR.

The repository turns Claude Code's attribution off for everyone in `.claude/settings.json`:

```json
{
  "attribution": {
    "commit": "",
    "pr": "",
    "sessionUrl": false
  }
}
```

This object form works across Claude Code versions. Newer versions also accept `"attribution": false`. If you use another AI tool, switch off its attribution or co-author option in that tool's settings.

**This is checked on your computer, before anything is pushed.** `bun run setup` turns on two git hooks:

- `commit-msg` rejects a commit message with AI attribution.
- `pre-push` checks every commit being pushed and stops the push if one slips through.

They don't see PR titles or descriptions, so read yours before you submit it.

---

## 7. Checks and releases

### On every pull request (`ci.yml`)
1. `bun install`
2. typecheck, lint, test
3. Build `apps/web` and `apps/play`

A red check blocks merging. Click into the failed step to see why. It is usually a type error or formatting (`bun run format` fixes the latter).

### Cloud deploys
Vercel deploys `apps/web` automatically: previews for PRs, production when `main` changes. No manual step.

### Console releases (`release.yml`)

A release is two commands from the maintainer. Everything else is automatic.

```bash
bun run release prepare 0.3.0   # on main: makes the branch release/v0.3.0
git push -u origin release/v0.3.0   # open a pull request, wait for green, merge it
git switch main && git pull
bun run release tag 0.3.0       # tags main and pushes the tag
```

`prepare` moves the "Unreleased" notes in `CHANGELOG.md` under the new version and date, sets
`latest` in `apps/web/src/lib/console-versions.ts`, runs `bun run check` and commits. It refuses
if the tree is dirty, you aren't on an up-to-date `main`, the version isn't newer, or nothing is
waiting to be released. It pushes nothing. `tag` asks you to type the tag before it pushes, and
pushes only the tag, never `main`.

Pushing the tag starts the workflow, which:
1. Checks again that the changelog section exists, `latest` matches and the tag is on `main`.
2. Runs `bun run check`, then builds `apps/play` and compiles the console for **Windows x64,
   macOS arm64, macOS x64 and Linux x64**, each zipped with its "How to start" guide.
3. **Tries each zip on its own system** (Windows, macOS arm64, macOS Intel, Linux). It unpacks the
   zip, starts the program, opens `/`, `/tv` and `/host`, and plays a whole game with 50
   simulated phones. It also checks the program says the version it was built as.
4. Only if all four pass, publishes to **GitHub Releases**, where the admin dashboard links to
   them. A version with a suffix, such as `1.0.0-beta`, is marked as a pre-release.

#### Rehearsing a release, and testing from another computer

To try the whole thing without releasing anything: on GitHub, **Actions → Release → Run workflow**,
choose the branch, and give a version with a suffix, such as `0.3.0-rc.1`. Leave the cloud address
blank for the production cloud, or give a preview deployment's address to try a change to the
cloud app too.

It does the same build and the same four-system test, then leaves a **draft** release named
"Rehearsal 0.3.0-rc.1". No tag is made, nothing is public, and `main` is untouched. A rehearsal
can't be taken for a release: the version needs a suffix, and `latest` never points at one.

Then, on the other computer:
1. Open the draft under **Releases** (you must be signed in) and download the zip for that system.
2. Unzip it and follow "How to start.txt": allow it through the firewall on private networks, and
   say yes to the unsigned-program warning.
3. Activate it with a code from the admin dashboard, download an exercise, play with phones on
   the same Wi-Fi, and check that the results reach the cloud.
4. Delete the draft when you are done.

To try a build by hand on a computer where you have the code, without GitHub:

```bash
LOQUIZ_VERSION=0.3.0-rc.1 bun run build:console --all
bun run smoke-release dist/lo-quiz-0.3.0-rc.1-linux-x64.zip 50
```

`smoke-release` also takes a program built with `bun run build:console` (no zip). It uses its own
data folder and port 4798, so it never touches a real game.

**Versions** follow `MAJOR.MINOR.PATCH`. The console checks for a newer version when it starts. If a change breaks old consoles (for example a new laptop API rule), the maintainer raises the **minimum supported version** in the cloud settings, and older consoles will ask to be updated.

> Builds are unsigned. The "How to start" guide explains the one-time "open anyway" step on Windows and macOS.

---

## 8. Getting started as a volunteer

New here? Welcome. Nobody expects you to know everything.

1. Read the **Project Brief** (10 minutes).
2. Skim **System Architecture**. The diagrams matter more than the text.
3. Get the project running (section 3). If you get stuck, that's a useful bug report about this doc.
4. Pick a `good first issue`. Docs fixes, small UI tweaks and extra tests are great starts.
5. Ask questions in the issue or the team chat. Asking early is better than staying stuck.

---

## 9. Troubleshooting

| Problem | Try this |
|---|---|
| A `db:` command is refused | Run `bunx supabase login`, and check `NEXT_PUBLIC_SUPABASE_URL` in `apps/web/.env.local` is your project. |
| Port 4747, 3000 or 5173 already in use | Stop the other program, or change the port in that app's env file. A release console moves to the next free port by itself and the dashboard says so; it refuses to start only if another Lo! Quiz is already running. |
| Phone can't open the player page | Same Wi-Fi as the laptop? Firewall allowing Private networks? Using the laptop's IP, not `localhost`? Some routers block devices from seeing each other ("client isolation"). |
| Type errors about database tables after pulling | Someone added a migration. Run `bun run db:push` then `bun run db:types`. |
| Console says "device not activated" | `.data` was cleared or you switched databases. Create a new activation code and activate again. |
| CI fails on formatting | Run `bun run format` and commit. |
| A commit or push is rejected for AI attribution | Remove the line from the message: `git commit --amend`, or `git rebase -i` for older commits. |

---

## Related docs

- **Project Brief**: what we're building and why
- **System Architecture**: the parts and how they talk
- **Domain Model**: the shared vocabulary
- **Entity Relationship Diagram**: the database
- **Technical Specification**: rules, messages, API and data in detail
- **Stack Decisions**: what we chose and why
