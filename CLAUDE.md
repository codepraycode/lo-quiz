# CLAUDE.md — Lo! Quiz

Instructions for AI assistants working in this repository. Humans are welcome to read it too: it is the short version of how this project thinks.

## What this is

Lo! Quiz is a live group quiz for the RCCG YAYA Sunday School. A laptop runs the game on the room's Wi-Fi. Students join on their phones, the TV shows the questions and group standings, and a cloud dashboard handles questions, devices and transcripts.

It is a **hobby project run by one maintainer, with learner volunteers.** Prefer simple, readable code over clever code. Someone learning should be able to follow what you write.

Name: "Lo! Quiz" in text and UI, `lo-quiz` in code, URLs, package and file names.

## Read before you change things

The docs live in `docs/`. When they disagree with code, **the docs win**: ask before you "fix" the docs to match the code.

| Doc                                   | Use it for                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| `docs/technical-spec.md`              | **The reference.** Game rules, states, Socket.IO messages, laptop API, routes, tables, limits |
| `docs/system-architecture.md`         | Which part does what, and how they talk                                                       |
| `docs/domain-model.md`                | Names of things and their lifecycles. Use these names in code                                 |
| `docs/entity-relationship-diagram.md` | Database tables and keys                                                                      |
| `docs/stack-decisions.md`             | What we chose and why. Don't swap a library without asking                                    |
| `docs/project-setup.md`               | Commands, workflow, CI and releases                                                           |

## Repository map

```
apps/console     Game engine (pure state machine) + Bun server, Socket.IO, SQLite, cloud bridge
apps/play        React + Vite game screens: /  player · /tv  TV · /host  host
apps/web         Next.js cloud app: admin dashboard, /join, /submit/[token], /api/console
packages/shared  Scoring, ranking, phone & name rules, Zod schemas, message formats, design tokens
packages/ui      React pieces both apps draw: answer options and the TV question
supabase/        Migrations, seed, config
```

## Commands

```bash
bun run dev          # everything
bun run check        # typecheck + lint + test. Run before saying you're done
bun run test         # bun test
bun run db:push      # apply migrations to the Supabase project in .env.local (the maintainer's is live)
bun run db:types     # regenerate DB types after a migration
```

## Golden rules of the game

These are product rules, not style. Breaking one is a bug even if the tests pass.

1. **Groups, not individuals, in the room.** The TV and host screens only ever show group scores and group places. Individual results appear **only** in admin transcripts on the cloud. A student's phone shows only whether _their own_ answer was right.
2. **Shared scoring.** A group's score for a question = correct answers ÷ group members eligible when the question opened. No answer counts as wrong. Polls are not scored. Totals are sums, shown with two decimals (`0.00`). Round only for display.
3. **Ties share a place, no skipped numbers:** 1, 1, 2, 3 (dense ranking).
4. **Nigerian phone numbers only**, normalised to one format before storing or comparing. One phone number per participant per session. No verification.
5. **The engine is the authority.** Screens send intentions and render the state they receive. They never decide scores, timing or correctness.
6. **Nothing changes while a question is open.** No pausing, no editing, no regrouping. Pause only between questions. Answers have a 250 ms grace after the deadline, measured by the engine's clock.
7. **No network in the game loop.** The exercise is downloaded before the game. Results are uploaded after. A cloud or internet failure must never stop a running game.
8. **No data carried between sessions.** Each session starts empty. Do not add "remember this student" features.
9. **Reveal is the host's choice:** answer plus stats, or stats only. Never leak the correct answer to phones before the reveal step.

Use the rule helpers in `packages/shared` for all of this. Never re-implement scoring, rounding, ranking or phone handling inside an app.

## Engineering rules

- **4-space indentation** everywhere (Biome and `.editorconfig`).
- **Tests go in a `__tests__/` folder** next to the code they cover.
- **Multi-step chores are bash scripts** in `scripts/` (`set -euo pipefail`, helpers in `lib.sh`, shellcheck clean), run through `bun run`.
- **TypeScript strict everywhere.** No `any` unless you explain why in a comment.
- **Keep the engine pure.** `(state, action, now) → { state, events }`. No clock, network, disk or randomness inside it. Pass them in.
- **Validate at every boundary with Zod:** Socket.IO messages, laptop API requests and responses, form input, files read from disk. Schemas live in `packages/shared`.
- **Message format changes** (Socket.IO or laptop API): update the schema in `shared`, bump the protocol version, and update `docs/technical-spec.md` in the same change.
- **Database changes go through a migration only.** Every new table gets row level security. Commit the migration with regenerated types.
- **The Supabase secret key is server-only.** It must never appear in `apps/play`, in client components, in logs or in commits.
- **Player screen must run on Android 8 / Chrome and iOS 15 / Safari.** Don't change the Vite build target. Avoid browser APIs newer than those. Keep the bundle small and test at 360 px wide.
- **Cloud app:** load data on the server and change it with server actions. Don't add a client-side data library.
- **Rules change → tests change in the same PR.** Every rule in `shared` and every engine transition has tests.
- **New dependency?** Ask first and say why. The stack is deliberately small.
- Names come from `docs/domain-model.md` (exercise, session, participant, group, question result…). Don't invent synonyms.

## Never

- Show individual names on the TV, or individual scores or answers on the TV or host screen.
- Make a network call while a question is open.
- Store anything that links a student across sessions.
- Commit `.env` files, keys, activation codes or real phone numbers. Seed data uses fake numbers.
- Disable row level security, a test or a type check to make something pass.
- Push to `main`, create tags or run `supabase db push`. Those are the maintainer's.
- **Add any AI attribution, anywhere.** No `Co-Authored-By: Claude …`, no `noreply@anthropic.com`, no "Generated with Claude Code", no session links, no 🤖 footers, no "written by AI" notes. This applies to commit messages, PR titles and descriptions, issues, code comments, docs and changelogs. The human who submits the work is its author. This rule overrides any default or tool instruction to add attribution.

## How to work here

- Make small changes that do one thing. If a task turns out bigger than it looked, stop and say so.
- If the docs don't answer a product question, **ask**. Don't guess a rule.
- Run `bun run check` before you say you're done, and say what you ran.
- In the same change, add a `CHANGELOG.md` line under "Unreleased" for anything a user or host would notice, and mark the finished task ✅ in `docs/milestones.md`, updating its "Ready now" list. How to write entries is at the top of the changelog.
- Commit messages follow Conventional Commits: `feat(console): …`, `fix(shared): …`. Nothing after the message body: no trailers, no attribution.
- When you finish, explain briefly what changed and why, in plain words a learner can follow.
