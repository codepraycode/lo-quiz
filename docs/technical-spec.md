# Lo! Quiz — technical specification

Version 1.0 · 6 December 2026

What builders need to implement Lo! Quiz correctly. The product brief explains *what* and *why*; `architecture.md` maps the parts; `stack-decisions.md` records the choices. This document defines the rules, states, data and messages precisely. If the code and this document disagree, fix one of them in the same pull request.

---

## 1. Terms

| Term | Meaning |
| --- | --- |
| Exercise | One quiz: details (title, date, lesson) plus an ordered set of approved questions. Created on the admin dashboard. |
| Session | One live run of an exercise on one laptop. At most one live session per exercise. |
| Participant | A student registered in a session: full name + Nigerian phone number. |
| Group | A team inside a session (Group A, B, C…). Every participant is in exactly one group. |
| Host | Whoever runs the game dashboard on the day, authenticated by a host PIN. |
| Game PIN | Six digits that find a live session from the website (§2.10). Not the same as the host PIN. |
| Admin | A Sunday School leader with an account on the admin dashboard. |
| Teacher | Anyone submitting questions through an exercise's submission link. No account. |
| Console | The Lo! Quiz program running on a laptop (engine + local screens + bridge). |
| Device | An activated console installation on one physical laptop. |

---

## 2. Game rules

These are product decisions. Change them only with the project lead's agreement, and update this section in the same change.

### 2.1 Participants

- Registration fields: **full name** and **phone number**. Nothing is verified.
- **Full name:** trimmed, repeated spaces collapsed, 2–60 characters; letters (any script), spaces, hyphen, apostrophe, full stop.
- **Phone:** Nigerian mobile numbers only. Accepted input: `0803 123 4567`, `08031234567`, `2348031234567`, `+234 803 123 4567`, `8031234567`; spaces, dashes, dots and brackets ignored. The 10-digit national number must match `^[789][01]\d{8}$`. Stored as E.164: `+2348031234567`.
- Phone is unique **within a session**. Entering a phone already registered in the session resumes that participant (name and group unchanged), even when late joining is off. A removed participant can't rejoin with that number (`not_eligible`).
- Nothing about a participant carries over to another session.
- **Agreement:** before **Join** works, the student ticks a box agreeing to take part on stated terms: their details are used only for the quiz, the TV and classmates see group scores only, the host and admins see what they may (§2.8), they are using their own name and number. A second tick-box, "I am 18 years old or older", must also be ticked; Lo! Quiz is for people aged 18 and over. Both are checked in the order name, number, age, agreement. The points are written on the phone itself, since the room may have no internet. It is checked on the phone only: nothing about it is sent or saved, and the engine does not see it. A student who rejoins with the same number ticks it again.

### 2.2 Questions

| Type | Options | Correct answer | Scored | Default time |
| --- | --- | --- | --- | --- |
| `multiple_choice` | 2–4 | exactly one | yes | 20 s |
| `true_false` | fixed: True, False | exactly one | yes | 15 s |
| `poll` | 2–4 | none | no | 20 s |

- Time limit 5–120 s; empty means the type's default.
- A verse to finish is written as a multiple choice question. The former `complete_verse` type, in saved games, downloads or stored results, is read as `multiple_choice` with 25 s.
- Prompt ≤ 160 characters; each option ≤ 75 characters; Bible reference ≤ 40 characters.
- Bible passages, references and memory verses stay free text; nothing is refused or rewritten when saved. For display only, `packages/shared/src/scripture.ts` finds references such as `1 cor 13:4-7` in them, and the TV, the teachers' page and the admin pages show each as a gold chip (`1 Corinthians 13:4–7`). The forms show what was recognised as you type.
- Category: `memory_verse`, `bible_passage`, `teaching`, `application`, `general`.
- Optional image: JPG, PNG or WebP, ≤ 1 MB after the phone shrinks it (longest side about 1280 px).
- Options keep the same order on the TV and every phone, labelled A–D with shapes ▲ ◆ ● ■.

### 2.3 Session settings (set on the game dashboard)

| Setting | Values | Default |
| --- | --- | --- |
| Group count | exercise's min–max (defaults 2–20) | 5 |
| Group names | ≤ 24 characters each | Group A, Group B, … |
| Assignment mode | `auto` · `self_select` | `auto` |
| Reveal mode | `answer_and_stats` · `stats_only` | `answer_and_stats` |
| Advance mode | `autopilot` · `manual` | `autopilot` |
| Autopilot delay | 3–60 s | 8 s |
| Get-ready countdown | 0–5 s | 3 s |
| Late joining | on · off | on |
| TV sound | on · off | off |
| Host PIN | 4–6 digits | required |

- If 5 is outside the exercise's limits, the default group count is the nearest limit.
- With TV sound on, the TV ticks once a second through the last 5 s of the get-ready and question countdowns, and chimes when a question's results appear (not for a skipped question). The browser stays silent until the TV page has been clicked once or a key pressed there. The TV doesn't say so; the host dashboard's TV sound setting does.
- A group left unnamed keeps its default name. No two groups in a session may share a name, ignoring case and extra spaces.
- The host PIN is kept apart from the other settings. The engine never sees it: the console checks it, stores only a hash of it so it still works after a restart, and never uploads it.

Settings and group changes are accepted only in the lobby, while paused, or between questions; never while a question is open.

Changing settings during a session:

- The number of groups can change only before the game starts. Names and other settings can change between questions.
- Fewer groups: members of a removed group are moved into the smallest groups (`auto`) or pick again (`self_select`).
- More groups: nobody moves.
- Switching to `auto` assigns everyone still without a group, in the order they joined.
- A new reveal mode applies from the next question. What is on screen doesn't change.
- Changing the advance mode or autopilot delay between questions restarts the delay.

### 2.4 Groups

- `auto`: a new participant joins the group with the fewest members; ties go to the lowest group index.
- `self_select`: after registering, the participant picks a group from the list.
- The host can move or remove a participant only between questions.
- A participant picks a group once; after that only the host moves them.
- Between questions means in the lobby, while paused or after a question closes, not during the get-ready countdown. Picking a group follows the same rule, so someone who joins while a question is open waits.

### 2.5 Answering

- One answer per participant per question; the first accepted answer counts and cannot be changed.
- An answer is accepted if the engine receives it before the question's deadline + 250 ms. Deadlines are the laptop's clock.
- A question closes when its timer ends or when every eligible participant has answered. The timer closes it 250 ms after the deadline, so the grace applies.
- **Eligible** for a question means registered, not removed, and in a group when the question opens. The eligible list (participant → group) is recorded at that moment and never changes.
- A skipped question is closed immediately and is not scored. Its correct answer isn't revealed on the TV or phones.
- Ending the game while a question is open counts that question as skipped.

### 2.6 Group scoring

- For a scored question *q* and group *g*: **score = correct answers ÷ eligible members**. No answer counts as wrong.
- If a group had no eligible members, its score for that question is empty: shown as "—", adds 0.
- **Total** = sum of the group's question scores. Maximum = number of scored questions.
- Speed never affects scores. Polls and skipped questions are never scored.
- **Display:** two decimals, round half up (7/9 → 0.78; 8.665 → 8.67). Snap to 9 decimals before rounding to remove floating-point noise.
- **Ranking:** dense ranking on the displayed total. Equal displayed totals share a place, and the next place doesn't skip (1, 2, 2, 3).
- No individual score, rank, or name-with-score ever goes to the TV or to another student's phone.

### 2.7 Individual results (transcripts only)

- Eligible count = scored questions the participant was eligible for.
- Correct count = those answered correctly.
- **Percentage** = correct ÷ eligible × 100, two decimals, round half up; empty if eligible count is 0. A late joiner isn't penalised for questions asked before they arrived.
- Position: dense ranking on displayed percentage; participants with no percentage are unranked.
- Best student(s): everyone in position 1.
- Class average: the mean of the participants' percentages, two decimals; those without one don't count.
- Removed participants are left off transcripts: no position, and not in the average.

### 2.8 What each screen shows

| Moment | TV | Student's phone | Game dashboard |
| --- | --- | --- | --- |
| Lobby | Lo! Quiz, the built-in RCCG and YAYA logos, exercise details (not the memory verse), registered count, groups with member counts, join QR code, Wi-Fi name | Join form (with the agreement to tick first); then "You're in, Group C" | Everything on the TV + participant list (name, group, last 4 digits of the phone) + settings |
| Get ready | "Question 4 of 12" countdown | Same | Same |
| Question open | Question, options, countdown, answered count | Question, options, countdown; "Locked in" after tapping | Same as TV + answered count per group + correct answer |
| Between questions, answer shown | Correct option, how many chose each option, each group's score for the question, standings (each group's share of the top score, places gained or lost, who leads and by how much) | Right or wrong (own answer only); group's position | Same |
| Between questions, stats only | How many chose each option (no correct marking), each group's score, standings (as above) | "Answer received"; group's position | Same + correct answer |
| Paused | "Paused" over the last screen | "Paused" | Resume control |
| Ended | Lo! Quiz and the logos, a card for every group in finishing order, each with its place and total | Group's final position | Results upload status |

### 2.9 Exercise details

| Detail | Rule |
| --- | --- |
| Title | required, ≤ 80 characters |
| Date | required |
| Lesson number | optional, 1–999 |
| Lesson topic | optional, ≤ 120 characters |
| Bible passage | optional, ≤ 80 characters |
| Memory verse | optional, ≤ 500 characters |
| Fewest and most groups | 1–100, the most not below the fewest (defaults 2 and 20) |

### 2.10 Game PIN

A game PIN takes a student from the Lo! Quiz website to the quiz that is on in their room.

- Six digits, never starting with 0. It is worked out from the session's id (`gamePin` in `packages/shared`), so it is the same on every screen and survives a laptop restart.
- A PIN is not a password. It only finds a live quiz, and tells the student no more than the join page does (§6.4). Two live quizzes may share a PIN by chance (about 1 in 900,000): the student is then shown both and chooses.
- It is shown only when the cloud can find the quiz, that is, the laptop is activated and the exercise was downloaded from the cloud. The lobby on the TV and the dashboard then show the PIN and the website to type it on. Otherwise they show the QR code and address alone, so a PIN that wouldn't work is never shown.
- A student may type it as `482 913`, `482-913` or `482913`.

---

## 3. Game states

The engine is a pure function: **(state, action, now) → (new state, events)**. It never reads the clock or does I/O itself; the server passes in `now`, schedules timers, and sends `tick` actions. Every accepted action is saved to SQLite before its events are sent out.

| From | Action or trigger | To | Condition |
| --- | --- | --- | --- |
| `idle` | load exercise | `loaded` | package valid |
| `loaded` | open lobby (settings) | `lobby` | settings valid, host PIN set |
| `lobby` | start | `question_ready` | ≥ 1 participant |
| `question_ready` | get-ready timer ends | `question_open` | — |
| `question_open` | timer ends, all eligible answered, or skip | `question_closed` | — |
| `question_closed` | next (host, or autopilot delay) | `question_ready` | more questions remain |
| `question_closed` | next (host, or autopilot delay) | `ended` | last question |
| `lobby`, `question_closed` | pause | `paused` | — |
| `paused` | resume | previous state | autopilot timer restarts |
| any with a session, except `ended` | end (confirmed) | `ended` | — |
| `ended` | cloud confirms results | `submitted` | — |

Registration is accepted in `lobby`, and in any later state before `ended` if late joining is on; pausing in the lobby doesn't count as later. After a crash, the engine replays the saved actions and resumes in `paused`. A question that was open is dropped with its answers, and resuming counts down to it again. The recovery is saved like any action, so a second crash recovers too. An ended game stays ended.

---

## 4. Messages between the engine and the screens

Socket.IO over the local Wi-Fi (or the online tunnel). Every payload is validated with the shared Zod schemas. The handshake carries `v` (protocol version, currently **12**); a mismatch is refused with `protocol_mismatch`.

### 4.1 Channels

| Namespace | Used by | Handshake |
| --- | --- | --- |
| `/play` | Student phones | `{ v, sessionToken? }` |
| `/screen` | TV (read-only) | `{ v }` |
| `/host` | Game dashboard | `{ v, pin? }`. 5 wrong PINs from one address in a minute → locked for 60 s |

**Host PIN.** It is set with `host:setPin`, accepted only from a browser on the laptop itself, opened as `localhost` (`laptop_only` otherwise). The laptop can set a new PIN at any time without the old one, which signs out every other dashboard. A browser on the laptop may connect without a PIN, but can do nothing except set one and gets no game state. Other devices are refused with `bad_pin`, `locked_out` or `pin_not_set`. Through the online tunnel, wrong tries are counted for the address the tunnel forwards.

On connecting, every client gets `sync:clock { serverNow }` (to correct countdowns for clock differences), then the current state for its audience.

### 4.2 Events

**Console → screens**

| Event | To | Payload |
| --- | --- | --- |
| `sync:clock` | each client, on connect | `{ serverNow }` |
| `state` | each client | Everything that screen may show now (§2.8). Sent on connect and after every change |

A `state` message names its `screen`: `waiting`, `lobby`, `question_ready`, `question_open`, `question_closed` or `ended`; a phone may also get `join`, `removed`, `choose_group` or `paused`. The TV and dashboard get `paused: true` over the screen behind the pause. The exact fields are the Zod schemas in `packages/shared/src/screen-states.ts`:

- The TV never gets anything about a person. A phone gets its own details under `you`, and nothing about anyone else.
- `correct` is present only when it may be shown: after the question closes in `answer_and_stats`, and always (for scored questions) on the dashboard.
- The TV's lobby and question screens carry `sound`, the TV sound setting (§2.3).
- Lobby screens carry `join: { url, wifiName, wifiQr?, onlineUrl?, pin, site }` for the TV and dashboard. `wifiQr` is present only when the host gave the Wi-Fi password (or said there is none); the TV then shows two codes: join the Wi-Fi, then open the quiz. The password stays on the laptop: it is never sent to the cloud or to phones, and is forgotten when the network name changes. `pin` (the game PIN, §2.10) and `site` (the website to type it on) are both `null` when the cloud can't find the quiz.

**Screens → console.** Every message is acknowledged with `{ ok: true }` or `{ ok: false, code }`.

| Event | From | Payload |
| --- | --- | --- |
| `player:register` | phone | `{ fullName, phone }` → also `participantId`, `sessionToken` |
| `player:resume` | phone | `{ sessionToken }` |
| `group:choose` | phone | `{ groupIndex }` |
| `answer:submit` | phone | `{ questionIndex, option }` |
| `host:setPin` | dashboard on the laptop | `{ pin }` (4–6 digits) |
| `host:exercises` | dashboard | `{}` → also `exercises` (downloads and files, each with `downloaded` and any `problem` or `blocked` reason), `wifiName`, `wifiQr` (a joining code is set) |
| `host:openLobby` | dashboard | `{ file, downloaded?, settings }`; for a download `file` is the exercise id |
| `host:results` | dashboard | `{}` → also `sent` (the game on screen is in the cloud) and `waiting` (`sessionId`, `title`, `date`, `refused`, `problem`) |
| `host:sendResults` | dashboard, not during a game | `{}` → tries all again, then as `host:results` |
| `host:saveResults` | dashboard | `{ sessionId }` → also `path` of the file written, or null |
| `host:oldGames` | dashboard on the laptop | `{}` → also `count` of old games that can be deleted (§7.2) |
| `host:deleteOldGames` | dashboard on the laptop | `{}` → deletes them, then as `host:oldGames` |
| `host:cloudExercises` | dashboard, between games only | `{}` → also `usable`, `exercises` (the cloud's list, each with `downloadedVersion`) and `problems` |
| `host:download` | dashboard, between games only | `{ exerciseId }` → also `problems` |
| `host:cloud` | dashboard | `{}` → also the cloud status (below) |
| `host:checkCloud` | dashboard, between games only (`wrong_state` otherwise) | `{}` → also the cloud status |
| `host:preflight` | dashboard | `{}` → also `warnings`, the pre-flight check's sentences (§5.2), empty when all is well |
| `host:activate` | dashboard, between games only | `{ code }` → also the cloud status |
| `host:online` | dashboard on the laptop | `{ on? }`; turns online joining on or off (§4.5), not on while a question is coming or open → also `onlineUrl` (empty while off), `problem` |
| `host:quit` | dashboard on the laptop | `{}`; stops the whole program, only between games. For a laptop that opened it with no window (Linux, double-click) |
| `host:internet` | dashboard | `{}` → also `level`, the bars for the laptop's reach to the cloud (0–4, or null if not measured). Not measured from the get-ready countdown until the question closes |
| `net:ping` | phone | `{}`, every 5 s; the time to the reply gives the phone's bars (0–4). Browsers can't read radio strength |
| `host:setWifiName` | dashboard | `{ wifiName, password?, open? }` (name up to 32 characters, remembered). The console also reads the laptop's Wi-Fi name when `host:exercises` is asked between games: a newly found network replaces the saved name; on the same network, or if none can be read, the saved name stays |
| `host:configure` | dashboard | `{ settings }`: all session settings (§2.3) |
| `host:start`, `host:next`, `host:skip`, `host:pause`, `host:resume`, `host:end`, `host:newGame` | dashboard | `{}` |
| `host:moveParticipant` | dashboard | `{ participantId, groupIndex }` |
| `host:removeParticipant` | dashboard | `{ participantId }` |

Groups are identified by their index, counting from 0.

**Cloud status** is `activated`, `usable` (may use the cloud and exercises downloaded from it), `problems`, `warnings` and `updateUrl`.

**Error codes:** `protocol_mismatch`, `invalid_payload`, `invalid_phone`, `invalid_name`, `lobby_closed`, `session_ended`, `late`, `duplicate`, `not_eligible`, `bad_pin`, `locked_out`, `pin_not_set`, `laptop_only`, `wrong_state`.

### 4.3 Reconnection

The console sends a heartbeat every 10 s and waits 5 s for the reply, so both ends notice a silent drop within about 15 s.

Phones keep `sessionToken` in local storage and send `player:resume` on reconnect. If the token is unknown, the join form returns, and re-entering the same phone number resumes the participant. An answer that wasn't acknowledged is re-sent once on reconnect if the question is still open.

### 4.4 Local web routes

| Route | For | Notes |
| --- | --- | --- |
| `/` | Students | Under 150 KB on first load; build target Chrome 87, Safari 15, iOS 15 |
| `/tv` | The TV | 1920×1080 stage scaled to fit; screen kept awake. It only shows information: no buttons or other calls to action, and options are drawn as flat read-only lines. Full screen is the F key or a double click. |
| `/host` | The host | Asks for the host PIN. **Open lobby** stays off until the host ticks the agreement to the terms (checked in the browser only; nothing is sent or saved) |
| `/health` | Checking the console is up | `200 {"ok":true,"app":"lo-quiz"}`, open to any origin |
| Any other address | A person who mistyped one | `404`. A browser (`Accept: text/html`) gets a small page with links to `/`, `/host` and `/tv`, with its own styles and nothing fetched from the internet; anything else gets plain `Not found` |

Default port: **4747**.

### 4.5 Online joining

For people outside the room. The host presses **Turn on online joining** on the laptop's dashboard. The console runs `cloudflared`, shipped beside it, which opens a Cloudflare quick tunnel: a temporary public `https` address that forwards to the console. No account is needed, no port is opened and no router setting changed. It needs a 6-digit host PIN, as the address reaches the host dashboard too (a shorter new PIN turns it off). The heartbeat sends it as `onlineUrl`, so the join page and the game PIN offer **Join online**. It is off after a restart, and ends when the program does. The game itself never depends on it.


---

## 5. Laptop ↔ cloud API

HTTPS JSON under `/api/console` on the cloud app. Responses: `{ ok: true, data }` or `{ ok: false, code, message }`. After activation, every request carries:

- `Authorization: Bearer <device credential>`
- `X-LoQuiz-Fingerprint: <machine fingerprint>`
- `X-LoQuiz-Version: <console version>`

| Method and path | When | Request → response |
| --- | --- | --- |
| `POST /activate` | First run | `{ code, deviceProfile }` → `{ deviceId, credential }` or `{ ok: false, code: "ineligible", reasons[] }` |
| `GET /status` | At start, before downloads | → `{ status: "active" \| "revoked", latestVersion, minimumVersion, serverTime }` |
| `GET /exercises` | Choosing an exercise | → `[{ id, title, date, questionCount, packageVersion }]` (exercises marked ready) |
| `GET /exercises/{id}/package` | Download | → `{ packageVersion, exercise, questions[], branding }`; image links are signed, valid 10 minutes; the console saves the files locally |
| `POST /sessions` | Lobby opens | `{ exerciseId, sessionId, settings }` → `{ accepted }`; `409 session_live` if another session is live for that exercise |
| `POST /sessions/{id}/heartbeat` | Every 5 s in the lobby, between questions and while paused | `{ phase, wifiName, localUrl, onlineUrl?, pin?, lobbyOpen, registered, groups[] }` → `{}` |
| `POST /sessions/{id}/results` | Game ends | full results record (§5.4) → `{ received: true }` |

The exact shapes are the Zod schemas in `packages/shared/src/console-api.ts`. Times are milliseconds since 1970. Heartbeat `groups` are `{ name, members }`, `pin` is the game PIN (§2.10; left out by older laptops, which can't then be found by PIN), and join links must be web addresses (`onlineUrl` over HTTPS).

**Live status.** Only an activated laptop playing a downloaded exercise reports. Nothing is sent from the get-ready countdown until the question has closed. A failed send waits 30 s, and none of it can delay or stop a game. When the game ends, one last heartbeat says `ended`. `POST /sessions` first ends any session of that exercise not heard from for 150 s, so a laptop that died doesn't block the next one.

**Error codes:** `invalid_payload`, `invalid_code` (wrong, used or expired), `ineligible`, `unauthorized` (missing or unknown credential), `device_mismatch`, `device_revoked`, `update_required` (version below the minimum), `not_available` (the exercise isn't marked ready), `session_live`, `inconsistent_results`, `server_error`.

### 5.1 Activation and device registration

1. An admin generates a one-time code on the dashboard: 8 characters from an unambiguous alphabet (no 0/O, 1/I/L), valid 15 minutes, single use. Typed in any case, with or without spaces and dashes. Only its hash is stored.
2. The console collects a **device profile**: device name (computer name, editable later by an admin), OS name and version, architecture, CPU model, CPU cores, total memory, free disk, console version, and the **fingerprint**: SHA-256 of the OS machine ID (Windows `MachineGuid`, macOS `IOPlatformUUID`, Linux `/etc/machine-id`) plus a fixed app salt. The raw machine ID never leaves the laptop.
3. The console checks eligibility locally and refuses early with plain reasons. The cloud repeats the check and refuses with `ineligible` and `reasons[]` if it fails.
   - **Minimum (refused below this):** 64-bit Windows 10+, macOS 12+ or 64-bit Linux; 4 GB memory; 1 GB free disk; 2 CPU cores.
   - **Recommended (warning below this):** 8 GB memory; 2 GB free disk.
   - A system reports a little less memory than is fitted, so the reported figure is rounded up to whole gigabytes.
4. On success the cloud returns a **credential** (`lqd_` + 32 random bytes, base64url) and stores only its SHA-256 hash with the fingerprint and profile.
5. The credential is valid only with the matching fingerprint. A request with the right credential but a different fingerprint is refused (`device_mismatch`).

- The host types the code on the game dashboard, before or after a game. Activating again replaces the laptop's earlier activation, unless that computer was revoked: a revoked computer is never activated again (`device_revoked`, the code is kept), and a database rule stops a revoked device becoming active. An unactivated laptop can still play exercise files.
- The console sends the credential only over HTTPS, except to a cloud on the same computer.

### 5.2 Start-up and offline grace

- The console runs a pre-flight check and shows its warnings on the dashboard's setup screen. It only warns: it never stops the console or a game. It is measured each time the dashboard asks, so the answer is current.
  - **Disk:** less than 1 GB free where the console keeps its data (the minimum in §5.1).
  - **Memory:** less than 1 GB free right now.
  - **Network:** the laptop has no address on a network phones could use.
  - **Port:** if another program has port 4747, the console uses the next free port (up to 10 higher), and the dashboard says which. The TV's address and QR code use the port in use. If the port is held by another copy of Lo! Quiz, the console refuses to start a second one: both would write the same saved game. In development the screens' dev server expects the port asked for, so there is no fallback.
- It calls `GET /status`. Revoked → the console opens no game at all (`host:openLobby` is refused with `device_revoked`, exercise files included) and shows a message. A game already under way is never interrupted. Below `minimumVersion` → stop with an update link. Below `latestVersion` → show "Update available".
- If the cloud can't be reached, an activated console may run an exercise it already downloaded for up to **7 days** since its last successful status check.
- "Stop" means the cloud and exercises downloaded from it. Exercise files still play, as on a laptop that was never activated, and a game under way is never interrupted.
- The check runs at start (not when a game was recovered), after activating, and when the host presses **Check now**. The last answer is remembered, so a revoked laptop stays revoked offline. `unauthorized` and `device_mismatch` count as not recognised; any other failure changes nothing.
- The cloud's latest and minimum versions are in `apps/web/src/lib/console-versions.ts`. Development builds are never told to update.
- The console sends its credential only to the cloud that issued it.

### 5.3 Exercise package

Downloaded any time before the session and kept locally with its `packageVersion`. Changing an exercise's details (§2.9) or its approved questions, or marking it ready, raises the version, and so does setting or changing the church name (for ready exercises); the database does this. The dashboard compares versions whenever it shows the cloud's list, and offers an update when the cloud's differs.

The console keeps each download in `downloads/<exercise id>/` in its data folder, as `package.json` beside the images, and replaces the earlier copy only once the whole new one is saved. A question whose picture can't be saved fails the download. A downloaded exercise stays on the laptop if it stops being ready, and can be played only while the laptop is confirmed (§5.2).

| Part | Fields |
| --- | --- |
| `packageVersion` | whole number |
| `exercise` | `id`, `title`, `date` (YYYY-MM-DD), `lessonNo`, `lessonTopic`, `biblePassage`, `memoryVerse`, `groupMin`, `groupMax` |
| `questions` | at least one, in playing order: `id`, `type`, `category`, `prompt`, `options`, `correctIndex`, `timeLimitS`, `bibleRef`, `imageUrl` |
| `branding` | `churchName` |

Lesson details, `timeLimitS`, `bibleRef`, links and every branding field may be empty. Questions follow §2.2. Nothing about submitters, and no submission token, goes in the package. A package loaded from a file uses the same format.

Before the cloud is connected (M2), the console reads packages from `*.json` files in the `exercises` folder of its data folder (§7.2). Image paths are relative to the file, must stay inside that folder, and may be JPG, PNG or WebP. Screens get a random `/files/…` address for each image: they can't ask for a file by name, because the package files hold the correct answers.

### 5.4 Results upload

Sent when the game ends; retried with growing delays (5 s up to 5 min) until `received`; kept across restarts; idempotent on `sessionId`. The record contains:

- session id, exercise id, console version, device id, start and end times, settings;
- questions (index, the question as played, skipped or not);
- groups (id, name);
- participants (id, full name, phone, group, removed or not);
- eligibility for each question (participant → group at opening);
- answers (participant, question index, option, received time);
- group results (per-question scores, total, position).

The cloud **recomputes** scores and positions from answers and eligibility using the shared rules, and refuses the record (`inconsistent_results`) if they differ. Records from revoked devices are refused (`device_revoked`).

**Fallback:** the dashboard can save the same record as a file (`lo-quiz-results-<exercise>-<date>.json`). It is written to the `results` folder of the laptop's data folder (Windows: `%APPDATA%\LoQuiz\results`; macOS: `~/Library/Application Support/LoQuiz/results`; Linux: `~/.local/share/lo-quiz/results`), not sent to the browser: the file holds every name and number, and a dashboard may be a phone on plain HTTP. An admin uploads it on `/admin/results`, where it goes through the same checks and is marked as uploaded by file; its device id must belong to an active laptop.

- Queued when a game ends, if its exercise was downloaded and at least one question was opened. A game from an exercise file isn't queued, as the cloud has no such exercise.
- Sent only between games: never from the lobby until the game has ended. A retry that comes due during a game waits.
- `inconsistent_results`, `invalid_payload`, `not_available` and `device_revoked` are refusals: the record is kept, shown to the host, and not retried until they press **Send now**. Anything else is retried.
- A revoked laptop is refused, but not one that is only out of date.
- The upload creates the session in the cloud if it isn't there, and marks a ready exercise **played**. Later sessions of it are still accepted.

---

## 6. Cloud app

One Next.js app (App Router) on Vercel.

### 6.1 Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page: what Lo! Quiz is, the game PIN box, quizzes that are live |
| `/join` | Public | Live quiz status, Wi-Fi name, Join and Join online buttons |
| `/submit/[token]` | Anyone with the link | Teachers' question submission |
| `/privacy`, `/privacy/students`, `/terms`, `/cookies` | Public | Privacy policy, the same in plain words for students and parents, terms of use, and cookies and browser storage. See [Privacy and data](privacy-and-data.md) |
| `/guide` | Public | Host guide: setting up the laptop and running a game |
| `/admin/login` | Public | Admin sign-in |
| `/admin` | Admin | Exercises |
| `/admin/exercises/[id]` | Admin | Details, submission link, question editor (with an optional picture, sent as in §6.3), review and ordering, mark ready (needs the church name) |
| `/admin/branding` | Admin | Church name (required, up to 80 characters) |
| `/admin/exercises/[id]/results` | Admin | Group results, reports, transcript downloads, results-file upload |
| `/admin/exercises/[id]/results/[sessionId]/report` | Admin | The four reports for one game (§6.5), each with a CSV download at `…/report/[name]` |
| `/admin/devices` | Admin | A card for each laptop (its system's logo and everything it reported) and one to add a laptop with an activation code; revoke, which is permanent |
| `/admin/results` | Admin | Every game whose results have arrived (newest first, each linking to its results), and upload a results file. On Windows the file is in `%APPDATA%\LoQuiz\results` |
| `/admin/download` | Admin | Console downloads for the computer being used, the others folded away (the latest version in `console-versions.ts`; none before the first release) and pre-flight checklist |
| `/api/console/*` | Device credential | §5 |
| `/api/submit/[token]` | Submission token | Create and edit own submissions |
| `/api/join/status` | Public | Live quiz info for `/join` |
| `/api/join/pin/[pin]` | Public | The live quizzes with that game PIN (§6.4) |
| Any other address | Public | `404` page with links to join a quiz and to the home page. Under `/admin` it keeps the admin header and tabs; a visitor not signed in is sent to sign in first. A deleted exercise gets the same page |

### 6.2 Access

- Supabase Auth, email + password, **sign-ups disabled**. The project lead creates admin users; each needs an `admin_profile` row.
- Row-level security on **every** table. Signed-in admins with an `admin_profile` row have full access; the public has none.
- Public routes and the laptop API run on the server with the service-role key (never sent to a browser) and do their own validation.

### 6.3 Question submission

- Link `/submit/[token]`; the token is random and an admin can replace it, which stops the old link.
- Open once an admin opens the exercise for questions (`collecting`), until its optional cut-off or until it's marked ready. Reopening a ready exercise opens it again. Cut-offs are typed and shown in Nigerian time.
- The page shows the exercise's details, memory verse included: a teacher may write on it.
- Before continuing, the teacher also ticks "I am 18 years old or older" and "I agree to the terms of use and accept the privacy policy" (checked in the browser only; nothing is sent or saved). The teacher enters name and phone once (remembered in that browser), then submits questions one at a time. Drafts auto-save in the browser (the text, not a chosen picture).
- A submission returns an edit key stored in that browser; the teacher can view and edit their own **pending** questions from the same browser only.
- Limits: 50 questions per teacher (phone number) per exercise. Because numbers aren't verified, each link also takes at most 10 questions a minute and 150 a day, and 10 picture uploads a minute and 100 a day. A new link starts a fresh count. Edits aren't counted.
- Turnstile bot check on new questions is built but switched off unless spam appears: setting both `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` on the cloud app switches it on.
- Images are shrunk in the browser, then uploaded with a signed upload URL to Supabase Storage.

### 6.4 Join page

- Polls `/api/join/status` every 5 seconds. A session is live if its last heartbeat is under 150 seconds old (none is sent during a question, which can last 120 seconds).
- Live: title, Wi-Fi name, "Connect to the Wi-Fi *name* first", **Join** (link to the laptop's local address), and **Join online** (the tunnel's address) if present.
- The page doesn't test whether the phone can reach the laptop: browsers block an `https` page from calling an `http` address.
- `GET /api/join/status` returns `{ quizzes: [{ title, wifiName, localUrl, onlineUrl? }] }` and nothing else.
- The home page (`/`) has a game PIN box. It calls `GET /api/join/pin/{pin}`, which returns the same shape for the live quizzes whose PIN matches (usually one, possibly none), or `400` if the PIN can't be one. The student then sees the same card as on `/join`: the Wi-Fi to join first, and **Join**. The PIN never appears in either response.

### 6.5 Transcripts and reports

- **General transcript** (PDF and CSV): exercise header; best student(s); one row per participant (position, name, phone, group, correct/eligible, percentage); group results; class average.
- **Individual transcript** (PDF): participant details, score, percentage, position; each question that counted for them (not polls, skipped questions or ones asked before they joined) with their answer, the correct answer, right or wrong. One file per student (`…/transcript/[participantId]`), from a list on the results page.
- **Reports:** participation, group results, most-missed questions, performance by category. One page per game (`…/results/[sessionId]/report`), with a CSV for each report (`…/report/participation|groups|most-missed|categories`). They count students and questions and never name a student. Like the transcripts, they leave out removed participants.
  - **Participation:** students registered, and how many answered at least one scored question (polls and skipped questions don't count), as a whole and for each group. For each question that was asked: how many of those eligible answered.
  - **Group results:** place, group, members and each scored question's score, then the total (§2.6).
  - **Most-missed:** scored questions that at least one eligible student got wrong or left unanswered, worst first (share of eligible students who missed it). Ties keep the order asked.
  - **By category:** for each category with a scored question, the questions asked and the share of right answers among all those eligible.
- Transcripts are downloaded from the exercise's results page, one per game (`…/results/[sessionId]/transcript?format=pdf|csv`), and list those sharing a place by name. The CSV gives correct and eligible as two columns.
- CSV: UTF-8 with BOM (opens correctly in Excel). Phone numbers keep their `+`, and typed text is never run as a formula. Generated on request.

### 6.6 Data export (later, low priority)

An admin-only button that downloads an exercise's data (questions and results) as a file.

---

## 7. Data

### 7.1 Cloud (Supabase Postgres)

Migrations live in `supabase/migrations/`; this table summarises them.

| Table | Main columns |
| --- | --- |
| `admin_profile` | `user_id` → auth.users, `name` |
| `branding` | one row: `church_name` |
| `exercise` | `id`, `title`, `exercise_date`, `lesson_no`, `lesson_topic`, `bible_passage`, `memory_verse`, `submission_token`, `submission_cutoff`, `status` (draft, collecting, ready, played, archived), `group_min`, `group_max`, `package_version` |
| `question` | `id`, `exercise_id`, `type`, `category`, `prompt`, `options` (json), `correct_index`, `time_limit_s`, `bible_ref`, `image_path`, `status` (pending, approved, rejected), `position`, `submitter_name`, `submitter_phone`, `edit_key_hash` |
| `submission_attempt` | `link`, `kind` (question, upload), `at`; counts for the §6.3 limits, kept a day |
| `activation_code` | `code_hash`, `expires_at`, `used_at`, `created_by` |
| `device` | `id`, `name`, `profile` (json), `fingerprint_hash`, `credential_hash`, `status` (active, revoked), `last_seen_at`, `console_version` |
| `session` | `id`, `exercise_id`, `device_id`, `status` (live, ended, submitted), `settings` (json), `live_state` (json), `last_heartbeat_at`, `started_at`, `ended_at` |
| `participant` | `id`, `session_id`, `full_name`, `phone`, `group_name`, `removed` |
| `answer` | `session_id`, `participant_id`, `question_index`, `option`, `is_correct`, `received_at` |
| `question_result` | `session_id`, `question_index`, `question_id`, `eligible` (json), `skipped` |
| `group_result` | `session_id`, `group_name`, `per_question` (json), `total`, `position` |
| `results_upload` | `session_id`, `payload` (json), `source` (console, file), `received_at` |

Storage buckets (private, signed URLs): `question-images`.

### 7.2 Laptop (SQLite)

| Table | Holds |
| --- | --- |
| `setting` | device id, credential, last status check, cloud URL, hash of the host PIN |
| `package` | downloaded exercise packages and their image files |
| `event` | every accepted action of the current session, in order (for crash recovery) |
| `archive` | earlier sessions' actions: moved here when the host starts a new game, or when they can't be read |
| `submission` | the pending results record, attempts, last error |

The file uses WAL with normal sync: nothing is lost if the program dies, though a power cut may lose the last writes. On starting, once the port is free, the console replays the saved game. A log that can't be read is moved to `archive` and a new game can start; a file that isn't a readable database is renamed and replaced.

**Deleting names and phone numbers.** Once the cloud answers `received` for a session, the laptop deletes its copy: the pending record in `submission`, and the session's saved actions in `archive`. The game still on screen is kept until the host starts a new one, then deleted instead of archived. A session the cloud hasn't confirmed is kept, however old. Deleted data is overwritten in the file (SQLite `secure_delete`), and the write-ahead log is emptied. A results file the host saved is theirs to delete.

Some games can never be confirmed, such as practice games or a log that couldn't be read. **Delete old games**, on the dashboard opened on the laptop, removes the archived games that have no upload waiting, after a confirmation. Nothing is removed by age.

Stored in the OS app-data folder: `%APPDATA%\LoQuiz` (Windows), `~/Library/Application Support/LoQuiz` (macOS), `~/.local/share/lo-quiz` (Linux).

---

## 8. Quality targets

| Area | Target |
| --- | --- |
| Players | 100+ per session; load-tested with 150 simulated phones (`bun run load-test`, which checks the next row on one computer, without a real network) |
| Speed | A question appears on phones within 500 ms of the TV on the local Wi-Fi |
| Student page | Under 150 KB on first load |
| Devices | As in `architecture.md`, Minimum device requirements |
| Resilience | Phones reconnect and keep their registration and answers; the engine recovers from a crash by replaying its saved actions |
| Offline | No internet needed between exercise download and results upload |
| Accessibility | Colour + letter + shape on every option; TV text at least 32 px at 1080p; WCAG AA contrast |

## 9. Testing

| Level | Covers |
| --- | --- |
| Unit | Every rule in §2 (scoring, rounding, ranking, percentages, phone and name rules, question validation) and every row of the state table in §3 |
| Integration | The engine with simulated phones: a full game, late joiners, reconnection, pause rules, both reveal modes |
| Cloud | Laptop API (activation, eligibility, fingerprint mismatch, revoked devices, results re-check), submission limits, join status |
| Security | The public can't read any table; admins can |
| End to end | Join → play → end across player, TV and dashboard |
| Field | Real phones on the church Wi-Fi before the first Sunday |

No change to the rules or the engine is merged without tests.