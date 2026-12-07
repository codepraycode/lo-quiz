# Lo! Quiz — Milestones and tasks

What to build, in what order, and what you can pick up today. There are no fixed dates.
What has already changed is in the [changelog](../CHANGELOG.md). Section numbers (§) refer to
the [technical specification](technical-spec.md).

## How to pick a task

1. Choose your level and take a task from [Ready now](#ready-now). Lower numbers matter more:
   **M2 comes before everything else**.
2. Open a GitHub issue titled with the ID, for example `M1-03: auto group assignment`, and say
   "I'll take this". One person, one task at a time.
3. Build it with tests. One task, one pull request.
4. In that pull request: mark the task ✅, update **Ready now**, and add a changelog line if users
   or hosts would notice. `bun run check` tells you if the lists disagree.

| Level | What to expect | Good for |
| --- | --- | --- |
| 🟢 Starter | Self-contained, and the spec says exactly what it should do | Your first contribution |
| 🟡 Intermediate | You need to understand one part of the project | After a task or two |
| 🔴 Advanced | Others build on it, or it involves security or recovery | The maintainer, or paired with them |

**Done means:** it matches the spec, has tests where there is logic, `bun run check` passes, and
screen changes come with a screenshot. If the spec doesn't answer a question, ask. Don't guess.

## Ready now

Everything these need is finished.

| Level | ID | Task |
| --- | --- | --- |
| 🟢 Starter | M3-07 | Shrink an image in the browser: longest side about 1280 px, under 1 MB (§2.2) |
| 🟢 Starter | M5-01 | CSV writer: UTF-8 with BOM, phone numbers keep their + in Excel (§6.5) |
| 🟢 Starter | M5-02 | Result summaries: positions, best students, class average (§2.7) |
| 🟡 Intermediate | M6-01 | Load test with 150 simulated phones (§8) |
| 🟢 Starter | M6-02 | Check on older phones: Android 8 and iOS 15 |
| 🟢 Starter | M2-13 | Test the hall's Wi-Fi with as many phones as possible. Do it early: new hardware takes time |
| 🟡 Intermediate | M2-14 | TV animations for the reveal (Motion) and optional sounds: countdown ticks, reveal chime (§2.3) |
| 🟡 Intermediate | M3-03 | Branding page: church name and logos |
| 🔴 Advanced | M3-06 | Teacher submission page with drafts and own edits (§6.3) |
| 🟡 Intermediate | M4-12 | Start-up pre-flight check: memory, disk, network and port warnings on the dashboard (§5.2) |
| 🟡 Intermediate | M4-08 | Heartbeat and the public join page (§6.4) |
| 🟡 Intermediate | M4-11 | Delete a session's names and phone numbers from the laptop once the cloud has its results, and add Delete old games (§7.2) |
| 🟡 Intermediate | M5-05 | Reports: participation, groups, most-missed, categories (§6.5) |
| 🟡 Intermediate | M6-03 | First tagged release, tried on Windows and macOS (maintainer) |

## Milestones

| # | Milestone | Status |
| --- | --- | --- |
| M0 | [Foundations](#m0-foundations) | ✅ done |
| M1 | [Game engine](#m1-game-engine) | ✅ done |
| M2 | [Play in a room](#m2-play-in-a-room) | ⏭️ next |
| M3 | [Prepare questions](#m3-prepare-questions) | ⬜ later |
| M4 | [Laptop meets cloud](#m4-laptop-meets-cloud) | ⬜ later |
| M5 | [Results](#m5-results) | ⬜ later |
| M6 | [First Sunday](#m6-first-sunday) | ⬜ later |

Starter tasks from later milestones are open early because they are isolated: finishing them
doesn't disturb the work in front.

---

## M0 Foundations

**Done when:** a contributor can set the project up and every check passes. ✅

Monorepo, shared rules (phone, name, scoring, ranking), database with access rules, CI, release
workflow, git hooks, scripts and team documents.

## M1 Game engine

**Done when:** a full game runs in tests, and every row of the state table (§3) is covered. ✅

The engine stays pure: `(state, action, now) → { state, events }`.

| Done | ID | Task | Level | Needs | Where |
| --- | --- | --- | --- | --- | --- |
| ✅ | M1-01 | Question rules schema: types, option counts, text limits, default times (§2.2) | 🟢 Starter | — | `packages/shared` |
| ✅ | M1-02 | Session settings schema with its defaults (§2.3) | 🟢 Starter | — | `packages/shared` |
| ✅ | M1-03 | Auto group assignment: smallest group, lowest index on ties (§2.4) | 🟢 Starter | — | `packages/shared` |
| ✅ | M1-04 | Exercise package schema (§5) | 🟡 Intermediate | M1-01 | `packages/shared` |
| ✅ | M1-05 | Engine core: state, actions and events; load an exercise and open the lobby (§3) | 🔴 Advanced | M1-02, M1-04 | `apps/console/src/engine` |
| ✅ | M1-06 | Registration, resume by phone number, late joining (§2.1) | 🟡 Intermediate | M1-03, M1-05 | `apps/console/src/engine` |
| ✅ | M1-07 | Choose a group; host moves or removes a participant (§2.4) | 🟡 Intermediate | M1-06 | `apps/console/src/engine` |
| ✅ | M1-08 | Question cycle: get ready, open, record who is eligible, close (§2.5, §3) | 🔴 Advanced | M1-06 | `apps/console/src/engine` |
| ✅ | M1-09 | Answers: one each, 250 ms grace, error codes (§2.5, §4.2) | 🟡 Intermediate | M1-08 | `apps/console/src/engine` |
| ✅ | M1-10 | Group scores and standings when a question closes (§2.6) | 🟡 Intermediate | M1-09 | `apps/console/src/engine` |
| ✅ | M1-11 | What each audience may see, with no early or individual leaks (§2.8) | 🔴 Advanced | M1-10 | `apps/console/src/engine` |
| ✅ | M1-12 | Pause, resume, skip and end (§3) | 🟡 Intermediate | M1-08 | `apps/console/src/engine` |
| ✅ | M1-13 | Crash recovery by replaying saved actions (§3) | 🔴 Advanced | M1-09, M1-12 | `apps/console/src/engine` |
| ✅ | M1-14 | Simulated full game: late joiners and both reveal modes (§9) | 🟡 Intermediate | M1-07, M1-11, M1-13 | `apps/console/src/engine` |
| ✅ | M1-15 | Change settings from the dashboard: `host:configure` (§2.3, §4.2) | 🟡 Intermediate | M1-07 | `apps/console/src/engine` |

## M2 Play in a room

**Done when:** a few real phones, the TV and the host dashboard finish a game, and the game survives a console restart.

The exercise is loaded from a file here, in the same format the cloud will send in M4.

| Done | ID | Task | Level | Needs | Where |
| --- | --- | --- | --- | --- | --- |
| ✅ | M2-01 | Answer option button: letter, shape and colour, readable at 360 px (§2.2, §8) | 🟢 Starter | — | `apps/play` |
| ✅ | M2-02 | TV stage: fixed 1920×1080 scaled to fit, fullscreen button, screen kept awake (§4.4) | 🟢 Starter | — | `apps/play` |
| ✅ | M2-03 | Bundle the two fonts for the TV; the player page stays under 150 KB | 🟢 Starter | — | `apps/play` |
| ✅ | M2-04 | Host PIN lockout rule: 5 wrong in a minute locks for 60 s (§4.1) | 🟢 Starter | — | `apps/console` |
| ✅ | M2-05 | Socket.IO message schemas (§4.2) | 🟡 Intermediate | M1-11 | `packages/shared` |
| ✅ | M2-06 | Connect the engine to the sockets and timers; load an exercise file | 🔴 Advanced | M2-05 | `apps/console` |
| ✅ | M2-07 | `/host` channel protected by the PIN (§4.1) | 🟡 Intermediate | M2-04, M2-06 | `apps/console` |
| ✅ | M2-08 | Save accepted actions in SQLite and recover after a restart (§7.2) | 🟡 Intermediate | M1-13, M2-06 | `apps/console` |
| ✅ | M2-09 | Player screens: join, group, answer, result | 🟡 Intermediate | M2-01, M2-06 | `apps/play` |
| ✅ | M2-10 | Phone reconnection and the "Reconnecting…" banner (§4.3) | 🟡 Intermediate | M2-09 | `apps/play` |
| ✅ | M2-11 | TV screens: lobby with QR code, question, statistics, standings, podium | 🟡 Intermediate | M2-02, M2-06 | `apps/play` |
| ✅ | M2-12 | Game dashboard: settings, participants and controls | 🟡 Intermediate | M1-15, M2-07 | `apps/play` |
| ⬜ | M2-13 | Test the hall's Wi-Fi with as many phones as possible. Do it early: new hardware takes time | 🟢 Starter | M2-09, M2-11 | the hall |
| ⬜ | M2-14 | TV animations for the reveal (Motion) and optional sounds: countdown ticks, reveal chime (§2.3) | 🟡 Intermediate | M2-11 | `apps/play` |

## M3 Prepare questions

**Done when:** an admin builds an exercise and marks it ready, including questions a teacher submitted through the link.

| Done | ID | Task | Level | Needs | Where |
| --- | --- | --- | --- | --- | --- |
| ✅ | M3-01 | Admin sign-in and protected `/admin` pages (§6.2) | 🔴 Advanced | — | `apps/web` |
| ✅ | M3-02 | List, create and edit exercises (§6.1) | 🟡 Intermediate | M3-01 | `apps/web` |
| ⬜ | M3-03 | Branding page: church name and logos | 🟡 Intermediate | M3-01 | `apps/web` |
| ✅ | M3-04 | Question editor with TV preview | 🟡 Intermediate | M1-01, M3-02 | `apps/web` |
| ✅ | M3-05 | Review, approve, reorder and mark ready | 🟡 Intermediate | M3-04 | `apps/web` |
| ⬜ | M3-06 | Teacher submission page with drafts and own edits (§6.3) | 🔴 Advanced | M3-04 | `apps/web` |
| ⬜ | M3-07 | Shrink an image in the browser: longest side about 1280 px, under 1 MB (§2.2) | 🟢 Starter | — | `apps/web` |
| ⬜ | M3-08 | Submission limits and throttling (§6.3) | 🟡 Intermediate | M3-06 | `apps/web` |

## M4 Laptop meets cloud

**Done when:** a new laptop activates, downloads an exercise, plays it and uploads the results.

| Done | ID | Task | Level | Needs | Where |
| --- | --- | --- | --- | --- | --- |
| ✅ | M4-01 | Activation code generator: 8 unambiguous characters, stored as a hash (§5.1) | 🟢 Starter | — | `apps/web` |
| ✅ | M4-02 | Laptop eligibility rule: refuse or warn, with plain reasons (§5.1) | 🟢 Starter | — | `packages/shared` |
| ✅ | M4-03 | Collect the device profile and machine fingerprint (§5.1) | 🟡 Intermediate | — | `apps/console` |
| ✅ | M4-04 | Laptop API schemas (§5) | 🟡 Intermediate | M1-04 | `packages/shared` |
| ✅ | M4-05 | Activation from start to finish, and the devices page | 🔴 Advanced | M3-01, M4-01, M4-02, M4-03, M4-04 | console, web |
| ✅ | M4-06 | Status check, version rules and 7-day offline grace (§5.2) | 🟡 Intermediate | M4-05 | console, web |
| ✅ | M4-07 | Exercise download (§5.3) | 🟡 Intermediate | M3-05, M4-05 | console, web |
| ⬜ | M4-08 | Heartbeat and the public join page (§6.4) | 🟡 Intermediate | M4-05 | console, web |
| ✅ | M4-09 | Retry delays for uploads: growing from 5 s to 5 min (§5.4) | 🟢 Starter | — | `apps/console` |
| ✅ | M4-10 | Results upload with cloud re-check and file fallback (§5.4) | 🔴 Advanced | M2-08, M4-07, M4-09 | console, web |
| ⬜ | M4-11 | Delete a session's names and phone numbers from the laptop once the cloud has its results, and add Delete old games (§7.2) | 🟡 Intermediate | M4-10 | `apps/console` |
| ⬜ | M4-12 | Start-up pre-flight check: memory, disk, network and port warnings on the dashboard (§5.2) | 🟡 Intermediate | M4-05 | `apps/console` |

## M5 Results

**Done when:** an admin downloads the transcripts for a played exercise.

| Done | ID | Task | Level | Needs | Where |
| --- | --- | --- | --- | --- | --- |
| ⬜ | M5-01 | CSV writer: UTF-8 with BOM, phone numbers keep their + in Excel (§6.5) | 🟢 Starter | — | `apps/web` |
| ⬜ | M5-02 | Result summaries: positions, best students, class average (§2.7) | 🟢 Starter | — | `packages/shared` |
| ⬜ | M5-03 | General transcript, PDF and CSV (§6.5) | 🟡 Intermediate | M4-10, M5-01, M5-02 | `apps/web` |
| ⬜ | M5-04 | Individual transcript, PDF (§6.5) | 🟡 Intermediate | M4-10, M5-02 | `apps/web` |
| ⬜ | M5-05 | Reports: participation, groups, most-missed, categories (§6.5) | 🟡 Intermediate | M4-10 | `apps/web` |

## M6 First Sunday

**Done when:** a trial run in the hall is over and what it taught us is written down.

| Done | ID | Task | Level | Needs | Where |
| --- | --- | --- | --- | --- | --- |
| ⬜ | M6-01 | Load test with 150 simulated phones (§8) | 🟡 Intermediate | M2-06 | `scripts/` |
| ⬜ | M6-02 | Check on older phones: Android 8 and iOS 15 | 🟢 Starter | M2-09 | real phones |
| ⬜ | M6-03 | First tagged release, tried on Windows and macOS (maintainer) | 🟡 Intermediate | M4-10 | release |
| ⬜ | M6-04 | Trial run in the hall | 🟡 Intermediate | M5-03, M6-01, M6-02, M6-03 | the hall |

## Later

Not part of any milestone yet.

- Data export for admins (§6.6)
- A second Supabase project for development

## Not a programmer?

Write sample questions from the Sunday School manual, or bring your phone to a test run and tell
us what felt confusing.
