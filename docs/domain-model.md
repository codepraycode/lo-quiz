# Lo! Quiz — Domain model

Version 1.0 · 6 December 2026

[TOC]

## 1. Purpose

This document models the **things** Lo! Quiz deals with: what they are, how they relate, which rules they must always obey, and how they move through their lifecycles. It is the shared vocabulary for the team. Code, database tables and screens should use these names.

The database design (tables and columns) is in *Entity relationship diagram*; the exact rules and messages are in *Technical specification*.

## 2. The four areas

The domain splits into four areas, each with a clear owner.

```mermaid
flowchart LR
    subgraph Prep["Preparation (cloud)"]
        E[Exercise]
        Q[Question]
        B[Branding]
    end
    subgraph Dev["Devices (cloud)"]
        D[Device]
        AC[Activation code]
    end
    subgraph Play["Play (laptop)"]
        S[Session]
        G[Group]
        P[Participant]
        A[Answer]
        QR[Question run]
    end
    subgraph Res["Results (cloud)"]
        RR[Results record]
        GR[Group result]
        T[Transcripts and reports]
    end

    Prep -- "exercise package" --> Play
    Dev -- "authorises" --> Play
    Play -- "results record" --> Res
```

| Area | Lives | Owned by | Contains |
| --- | --- | --- | --- |
| Preparation | Cloud | Admins and teachers | Exercises, questions, branding |
| Devices | Cloud | Admins | Activated laptops and their one-time codes |
| Play | Laptop | The game engine | Sessions, groups, participants, answers, question runs |
| Results | Cloud | Admins | Results records uploaded from laptops; transcripts and reports computed from them |

## 3. Domain class diagram

```mermaid
classDiagram
    direction LR

    class Exercise {
        +id
        +title
        +date
        +lessonNo
        +lessonTopic
        +biblePassage
        +memoryVerse
        +status
        +submissionToken
        +submissionCutoff
        +groupMin
        +groupMax
        +packageVersion
    }
    class Question {
        +id
        +type
        +category
        +prompt
        +options[2..4]
        +correctIndex
        +timeLimitS
        +bibleRef
        +image
        +status
        +position
    }
    class Submitter {
        +name
        +phone
        +editKey
    }
    class Branding {
        +churchName
    }
    class Admin {
        +id
        +name
        +email
    }
    class ActivationCode {
        +code
        +expiresAt
        +usedAt
    }
    class Device {
        +id
        +name
        +profile
        +fingerprint
        +credential
        +status
        +lastSeenAt
        +consoleVersion
    }
    class Session {
        +id
        +phase
        +settings
        +hostPin
        +startedAt
        +endedAt
    }
    class Group {
        +id
        +name
        +index
    }
    class Participant {
        +id
        +fullName
        +phone
        +sessionToken
        +removed
    }
    class QuestionRun {
        +index
        +openedAt
        +endsAt
        +eligible
        +skipped
    }
    class Answer {
        +option
        +receivedAt
        +isCorrect
    }
    class ResultsRecord {
        +sessionId
        +source
        +receivedAt
    }
    class GroupResult {
        +perQuestion
        +total
        +position
    }

    Admin "1" --> "*" Exercise : creates
    Exercise "1" *-- "*" Question : contains
    Submitter "1" --> "*" Question : submits
    Admin "1" --> "*" ActivationCode : generates
    ActivationCode "0..1" --> "1" Device : activates
    Exercise "1" --> "*" Session : played as
    Device "1" --> "*" Session : runs
    Session "1" *-- "1..*" Group : has
    Group "1" o-- "*" Participant : members
    Session "1" *-- "*" QuestionRun : plays
    QuestionRun "*" --> "1" Question : of
    Participant "1" --> "*" Answer : gives
    QuestionRun "1" *-- "*" Answer : collects
    Session "1" --> "0..1" ResultsRecord : uploads
    ResultsRecord "1" *-- "*" GroupResult : contains
```

## 4. Entities

### Exercise

One quiz, prepared on the admin dashboard and played on a laptop.

- **Key attributes:** title, date, lesson details (number, topic, Bible passage, memory verse), status, submission token and cut-off, group limits, package version.
- **Rules:**
  - Teachers can submit only while the status is *collecting* and before the cut-off.
  - Only *approved* questions, in their set order, go into the exercise package.
  - A *ready* exercise needs at least one approved question.
  - Every change to approved questions after *ready*, and every change to the exercise's details, increases the package version, so laptops can tell their copy is stale.
  - At most one live session per exercise at a time.

### Question

One question in an exercise.

- **Key attributes:** type, category, prompt, 2–4 options, correct option, time limit, Bible reference, image, status, position.
- **Rules:**
  - Scored types (multiple choice, true/false) have exactly one correct option; polls have none.
  - True/false options are fixed: True, False.
  - Prompt ≤ 160 characters; options ≤ 75; time limit 5–120 s or the type's default.
  - Teachers may edit only their own *pending* questions, from the browser that submitted them. Admins may edit any question.

### Submitter

The teacher behind a question. Not an account: a name, a phone number and an edit key remembered in their browser. Visible to admins only.

### Branding

The church's name, and the logos of the game's hosts. One per installation. Admins set the name on the dashboard; it is required before an exercise can be marked ready, and goes into every exercise package. Lo! Quiz is the product; the RCCG and YAYA logos are its hosts', built into the screens, with no page to change them.

### Admin

A Sunday School leader who signs in to the admin dashboard. Created by the project lead; no self sign-up.

### Activation code

A one-time code an admin generates to activate a laptop.

- **Rules:** 8 characters without look-alikes; valid 15 minutes; usable once; stored only as a hash.

### Device

One activated laptop.

- **Key attributes:** name, device profile (OS, architecture, CPU, cores, memory, disk), machine fingerprint, credential, status, last seen, console version.
- **Rules:**
  - Activation is refused if the laptop is below the minimum requirements.
  - The credential works only together with the same machine fingerprint.
  - A *revoked* device can't download exercises, start sessions or upload results, and its console opens no game once it has checked in. It can't be activated again.
  - An active device can run an already-downloaded exercise offline for up to 7 days since its last successful check.

### Session

One live run of an exercise on one device. The centre of the Play area.

- **Key attributes:** phase (see §6.5), settings (groups, assignment mode, reveal mode, advance mode, autopilot delay, get-ready time, late joining, sound), host PIN, start and end times.
- **Rules:**
  - Runs on exactly one device. If that laptop fails, the exercise restarts on another device as a new session.
  - Settings and group changes happen only in the lobby, while paused, or between questions.
  - Nothing from a session carries into another.

### Group

A team inside a session.

- **Rules:** names ≤ 24 characters; count within the exercise's limits. In *auto* mode, newcomers join the smallest group (lowest index on ties).

### Participant

A student registered in a session.

- **Key attributes:** full name, phone number, group, session token, removed flag.
- **Rules:**
  - Phone is unique within the session; entering it again resumes the same participant.
  - Belongs to exactly one group at any moment; moved or removed only between questions.
  - A removed participant stays in earlier questions' eligibility but is excluded from later ones.

### Question run

One question as it was played in a session.

- **Key attributes:** index, open time, deadline, eligibility snapshot (participant → group at opening), skipped flag, reveal mode at opening.
- **Rules:**
  - The eligibility snapshot is taken when the question opens and never changes.
  - Closes when the deadline passes or every eligible participant has answered.
  - A skipped run isn't scored.

### Answer

One participant's answer to one question run.

- **Rules:**
  - At most one per participant per question run; the first accepted answer is final.
  - Accepted only from eligible participants, and only before the deadline + 250 ms.

### Results record

The complete record of a finished session, uploaded by the laptop (or from a results file by an admin).

- **Rules:**
  - Unique per session; uploading again changes nothing.
  - Rejected if the cloud's recomputed scores differ from the record, or if the device is revoked.

### Group result

A group's per-question scores, total and position in a session. Stored with the results record so reports are fast, and always reproducible from answers and eligibility.

## 5. Value objects

Small values with their own rules, implemented once in the shared package.

| Value | Rule |
| --- | --- |
| Phone number | Nigerian mobile only; national number matches `^[789][01]\d{8}$`; stored as `+234XXXXXXXXXX` |
| Full name | 2–60 characters; letters, spaces, hyphen, apostrophe, full stop; spaces collapsed |
| Group score | Correct ÷ eligible for one question; empty if the group had no eligible members |
| Total | Sum of a group's scores; empty scores add 0 |
| Displayed number | Two decimals, round half up |
| Position | Dense ranking on the displayed value: 1, 2, 2, 3 |
| Percentage | Correct ÷ eligible questions × 100; empty if eligible is 0 |
| Host PIN | 4–6 digits |
| Machine fingerprint | SHA-256 of the OS machine ID plus an app salt |
| Option label | A–D, with shapes ▲ ◆ ● ■, same order everywhere |

## 6. Lifecycles

### 6.1 Exercise

```mermaid
stateDiagram-v2
    [*] --> draft : created
    draft --> collecting : submission link opened
    draft --> ready : admin marks ready, no submissions needed
    collecting --> ready : admin marks ready
    ready --> collecting : reopened for changes
    ready --> played : results received
    played --> archived : admin archives
    draft --> archived : abandoned
    archived --> [*]
```

### 6.2 Question

```mermaid
stateDiagram-v2
    [*] --> pending : submitted by a teacher
    pending --> pending : teacher edits own question
    pending --> approved : admin approves (or edits and approves)
    pending --> rejected : admin rejects
    approved --> pending : admin sends back
    rejected --> pending : admin reconsiders
    approved --> [*]
    rejected --> [*]
```

Questions an admin creates directly start as *approved*.

### 6.3 Activation code

```mermaid
stateDiagram-v2
    [*] --> unused : admin generates
    unused --> used : laptop activates
    unused --> expired : 15 minutes pass
    used --> [*]
    expired --> [*]
```

### 6.4 Device

```mermaid
stateDiagram-v2
    [*] --> active : activation succeeds
    active --> revoked : admin revokes
    revoked --> [*]
```

Revoking is permanent. A revoked computer is refused a new activation code, and the console on it opens no game.

### 6.5 Session (game phases)

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> loaded : exercise loaded
    loaded --> lobby : lobby opened
    lobby --> question_ready : host starts
    question_ready --> question_open : get-ready countdown ends
    question_open --> question_closed : time up, all answered, or skip
    question_closed --> question_ready : next, more questions
    question_closed --> ended : next, last question
    lobby --> paused : pause
    question_closed --> paused : pause
    paused --> lobby : resume
    paused --> question_closed : resume
    lobby --> ended : host ends
    question_ready --> ended : host ends
    question_open --> ended : host ends
    question_closed --> ended : host ends
    paused --> ended : host ends
    ended --> submitted : cloud confirms results
    submitted --> [*]
```

### 6.6 Participant

```mermaid
stateDiagram-v2
    [*] --> registered : name and phone accepted
    registered --> in_group : auto-assigned or chooses a group
    in_group --> in_group : host moves (between questions)
    in_group --> removed : host removes (between questions)
    in_group --> [*] : session ends
    removed --> [*]
```

### 6.7 Results record

```mermaid
stateDiagram-v2
    [*] --> pending_on_laptop : game ends
    pending_on_laptop --> pending_on_laptop : retry fails
    pending_on_laptop --> received : upload accepted
    pending_on_laptop --> saved_as_file : host saves a file
    saved_as_file --> received : admin uploads the file
    pending_on_laptop --> rejected : inconsistent or device revoked
    received --> [*]
    rejected --> [*]
```

## 7. Stored versus computed

| Data | Stored | Computed from |
| --- | --- | --- |
| Answers, eligibility snapshots, participants, groups | Yes (laptop, then cloud) | — |
| Group question scores and totals | Yes, with the results record | Answers + eligibility (shared rules); re-checked by the cloud |
| Standings and positions | Yes, with the results record | Totals (dense ranking) |
| Individual percentages and positions | No | Answers + eligibility, on demand |
| Transcripts (PDF, CSV) | No | Results record, on request |
| Reports (most-missed, by category) | No | Results record + questions, on request |

## 8. Where each entity lives

| Entity | Laptop | Cloud |
| --- | --- | --- |
| Exercise, Question, Branding | Copy, inside the downloaded package | Source of truth |
| Submitter | — | Yes (admins only) |
| Admin, Activation code | — | Yes |
| Device | Its own credential and fingerprint | Profile, hashes, status |
| Session, Group, Participant, Question run, Answer | Source of truth during the game | Copy, from the results record |
| Results record, Group result | Pending until uploaded | Yes |