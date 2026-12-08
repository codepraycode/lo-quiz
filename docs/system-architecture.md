# Lo! Quiz — System architecture

Version 1.0 · 6 December 2026

[TOC]

## 1. Overview

Lo! Quiz has two halves that meet only twice per exercise: once before the game and once after it.

- **Local half:** the **game console**, one program on a laptop at church. It runs the live game and serves the TV, the students' phones and the host's dashboard over the local Wi-Fi. It keeps working without internet.
- **Cloud half:** **one Next.js app on Vercel with Supabase** behind it. It handles everything around the game: exercises, teachers' question submission, the public join page, laptop registration and results transcripts.

Before a game, the laptop **downloads** the exercise. After the game, it **uploads** the results. Everything is TypeScript in one repository, and both halves use the same shared rules.

The reasons behind each choice are in *Stack decisions*. The exact rules, messages and data are in *Technical specification*.

## 2. System context

Who uses Lo! Quiz, and what it depends on.

```mermaid
flowchart TB
    student(["Student<br/>(phone)"])
    teacher(["Teacher<br/>(phone)"])
    admin(["Admin<br/>(any device)"])
    host(["Game host<br/>(laptop or phone)"])

    subgraph LQ["Lo! Quiz"]
        cloud["Cloud app<br/>exercises, submissions,<br/>join page, transcripts"]
        console["Game console<br/>live game on a laptop"]
    end

    tv["TV or projector"]
    router["Church Wi-Fi router"]
    gh["GitHub Releases<br/>console downloads"]
    cf["Cloudflare Tunnel<br/>optional online link"]

    teacher -- "submits questions" --> cloud
    admin -- "prepares exercises,<br/>downloads transcripts" --> cloud
    student -- "opens join page" --> cloud
    student -- "plays over Wi-Fi" --> router --> console
    student -. "plays from outside" .-> ngrok -.-> console
    host -- "runs the game" --> console
    console -- "HDMI" --> tv
    console <-- "exercise down,<br/>results up" --> cloud
    admin -- "downloads the console" --> gh
```

## 3. Containers

The running pieces and how they connect.

```mermaid
flowchart LR
    subgraph Cloud["Cloud"]
        direction TB
        subgraph Next["Next.js app on Vercel"]
            adminui["Admin dashboard<br/>/admin"]
            submit["Question submission<br/>/submit/[token]"]
            join["Join page<br/>/join"]
            api["Laptop API<br/>/api/console"]
        end
        subgraph Supa["Supabase"]
            pg[("Postgres<br/>row-level security")]
            auth["Auth<br/>admins only"]
            store[("Storage<br/>question images")]
        end
        adminui --> pg
        adminui --> auth
        submit --> pg
        submit --> store
        join --> pg
        api --> pg
        api --> store
    end

    subgraph Laptop["Laptop: game console (one program)"]
        direction TB
        http["Web server<br/>port 4747"]
        hub["Socket.IO hub"]
        engine["Game engine<br/>state machine"]
        sqlite[("SQLite")]
        bridge["Cloud bridge"]
        tunnel["cloudflared<br/>(optional)"]
        http --- hub --- engine
        engine --> sqlite
        bridge --> sqlite
        tunnel --> http
    end

    subgraph Browsers["Browsers on the local Wi-Fi"]
        player["Player screen /<br/>students' phones"]
        tvs["TV screen /tv"]
        hostui["Game dashboard /host"]
    end

    player <--> hub
    tvs <--> hub
    hostui <--> hub
    bridge -- "HTTPS" --> api
    join -. "link only" .-> http
```

| Container | Runs on | Responsibility |
| --- | --- | --- |
| Admin dashboard | Vercel | Exercises, question review, devices, church name, results and transcripts |
| Question submission | Vercel | Teachers submit questions from a secret link |
| Join page | Vercel | Tells students whether a quiz is live and links them to the laptop |
| Laptop API | Vercel | Activation, exercise download, live status, results upload |
| Supabase | Supabase cloud | Database, admin sign-in, file storage |
| Web server + Socket.IO hub | Laptop | Serves the local screens; live messaging with every browser |
| Game engine | Laptop | The game itself: states, timers, groups, scoring |
| SQLite | Laptop | Activation, downloaded exercises, saved game progress, pending results |
| Cloud bridge | Laptop | Everything the laptop says to the cloud |
| Player, TV and host screens | Browsers | One React app with three routes, served by the laptop |

## 4. Deployment and network

Where everything runs on the day, and how traffic flows.

```mermaid
flowchart LR
    subgraph Hall["Church hall"]
        subgraph LAN["Local Wi-Fi (client isolation off)"]
            phones["Students' phones"]
            hostphone["Host's phone (optional)"]
            laptop["Laptop<br/>Lo! Quiz console :4747"]
        end
        tv["TV"]
        laptop -- "HDMI, extended display" --> tv
    end

    subgraph Internet["Internet"]
        vercel["Vercel<br/>Next.js app"]
        supabase["Supabase"]
        cf["Cloudflare Tunnel"]
        outside["Phones outside the hall"]
    end

    phones -- "HTTP + WebSocket" --> laptop
    hostphone -- "HTTP + WebSocket (PIN)" --> laptop
    laptop -- "HTTPS (before and after the game)" --> vercel
    vercel --> supabase
    outside -- "HTTPS" --> cf -- "tunnel" --> laptop
```

| Connection | Protocol | When |
| --- | --- | --- |
| Phones, TV, dashboard → laptop | HTTP + WebSocket (Socket.IO) on port 4747 | During the session |
| Laptop → cloud | HTTPS requests | Activation, status check, exercise download, live status every 5 s (not during a question), results upload |
| Join page → laptop | A plain link only; no background requests | When a student taps Join |
| Phones outside → laptop | HTTPS through a Cloudflare tunnel | Only if the host enables online joining |
| Laptop → TV | HDMI as an extended display | During the session |

## 5. Key flows

### 5.1 Activating a laptop

```mermaid
sequenceDiagram
    actor Admin
    participant Dash as Admin dashboard
    participant API as Laptop API
    participant DB as Supabase
    participant Con as Console (laptop)
    actor Host

    Admin->>Dash: Generate activation code
    Dash->>DB: Store code hash (valid 15 min, single use)
    Dash-->>Admin: Show 8-character code
    Admin-->>Host: Shares the code
    Host->>Con: Enter code
    Con->>Con: Collect device profile and fingerprint
    Con->>Con: Check eligibility locally
    alt Laptop below minimum
        Con-->>Host: Refuse with reasons
    else Eligible
        Con->>API: POST /activate (code, profile)
        API->>DB: Verify code, re-check eligibility
        API->>DB: Store device, fingerprint hash, credential hash
        API-->>Con: deviceId + credential
        Con->>Con: Save credential in SQLite
        Con-->>Host: Activated
    end
```

### 5.2 Preparing an exercise

```mermaid
sequenceDiagram
    actor Admin
    participant Dash as Admin dashboard
    actor Teacher
    participant Sub as Submission page
    participant DB as Supabase
    participant Con as Console (laptop)

    Admin->>Dash: Create exercise
    Dash->>DB: Exercise (collecting) + submission token
    Admin-->>Teacher: Share submission link on WhatsApp
    loop Each question
        Teacher->>Sub: Fill form (live TV preview)
        Sub->>DB: Question (pending)
    end
    Admin->>Dash: Review, approve, edit, reorder
    Admin->>Dash: Mark exercise ready
    Dash->>DB: Status ready, package version +1
    Con->>DB: Download package (via Laptop API)
    Note over Con: Kept on the laptop, so the day itself needs no internet
```

### 5.3 A student joins

```mermaid
sequenceDiagram
    actor Student
    participant Join as Join page (cloud)
    participant Con as Console (laptop)
    participant TV

    Student->>Join: Open join link or scan poster
    Join->>Join: Poll live status every 5 s
    Join-->>Student: Title, Wi-Fi name, Join button
    Student->>Con: Tap Join (or scan the QR on the TV)
    Con-->>Student: Player screen
    Student->>Con: player:register (name, phone)
    Con->>Con: Validate, assign group
    Con-->>Student: You're in, Group C
    Con-->>TV: state:lobby (counts updated)
```

### 5.4 One question

```mermaid
sequenceDiagram
    actor Host
    participant Eng as Game engine
    participant DB as SQLite
    participant TV
    participant Ph as Phones

    Host->>Eng: host:next (or autopilot)
    Eng->>DB: Save action
    Eng-->>TV: state:questionReady
    Eng-->>Ph: state:questionReady
    Note over Eng: Get-ready countdown
    Eng-->>TV: state:questionOpen
    Eng-->>Ph: state:questionOpen
    loop Each student
        Ph->>Eng: answer:submit
        Eng->>DB: Save answer
        Eng-->>Ph: ack (Locked in)
        Eng-->>TV: state:answerCount
    end
    Note over Eng: Timer ends or everyone answered
    Eng->>DB: Save question close
    Eng-->>TV: state:questionClosed (stats, plus answer if shown)
    Eng-->>Ph: you:result (private, right or wrong only if shown)
    alt Autopilot
        Note over Eng: Wait the autopilot delay, then next question
    else Manual
        Host->>Eng: host:next
    end
```

### 5.5 Results upload

```mermaid
sequenceDiagram
    participant Con as Console (laptop)
    participant API as Laptop API
    participant DB as Supabase
    actor Admin

    Con->>Con: Game ends, build results record
    loop Until received (5 s up to 5 min between tries)
        Con->>API: POST /sessions/{id}/results
        alt Online and valid
            API->>API: Recompute scores with shared rules
            API->>DB: Store results
            API-->>Con: received
        else Offline or error
            Note over Con: Kept on the laptop, retried later
        end
    end
    opt Laptop never gets online
        Con-->>Admin: Results saved as a file
        Admin->>API: Upload file on the admin dashboard
        API->>DB: Same checks, marked as uploaded by file
    end
```

## 6. Trust boundaries

| Boundary | Who crosses it | Protection |
| --- | --- | --- |
| Phones → laptop | Students | Input validated against shared rules; the engine decides scores and timing; phones never see others' results |
| Host → laptop | Host | Host PIN; 5 wrong tries in a minute locks that device out for 60 s |
| Laptop → cloud | Activated laptops | Credential + machine fingerprint on every request; revocable; results re-checked |
| Teachers → cloud | Anyone with the link | Secret per-exercise link, cut-off, limits, throttling, admin approval |
| Admins → cloud | Invited admins | Email + password; sign-ups off |
| Public → cloud | Anyone | Join page only: a live quiz's title, Wi-Fi name and links |
| Cloud app → database | Server code only | Row-level security on every table; service key never sent to a browser |

## 7. When things go wrong

| Situation | What happens |
| --- | --- |
| Internet drops during the game | Nothing visible: the game runs on the laptop. The join page shows the last known status. Results upload later. |
| No internet on the day at all | An activated laptop runs an exercise downloaded earlier (up to 7 days since its last check). |
| A phone loses Wi-Fi | It reconnects automatically and keeps its registration and answers. |
| The console crashes or the laptop restarts | On restart it replays its saved actions and resumes paused; the host resumes. |
| The laptop dies completely | Restart the exercise on another activated laptop, including registration. |
| Results can't reach the cloud | Retried automatically; or saved as a file for an admin to upload. |
| A laptop is lost or misused | An admin revokes it; downloads and uploads are refused. |
| Wi-Fi is full | Overflow students join online through the tunnel on their own data. |

## 8. The parts at a glance

### Local

| Part | Does | Stack |
| --- | --- | --- |
| Game engine | Runs the game; applies the rules; talks to all screens; saves progress; finds the address, Wi-Fi name and QR | TypeScript on Bun (single executable), Socket.IO, hand-written state machine, SQLite |
| Game dashboard | Activation, exercise choice, settings, lobby management, game controls, hidden answers, results status | React + Vite (`/host`), Tailwind + shadcn/ui, host PIN |
| TV screen | Lobby, questions, countdown, stats, standings, final group cards | React (`/tv`), fixed 1920×1080 stage, Motion, bundled fonts |
| Player screen | Join, group, one-tap answers, private result, group position | React (`/`), under 150 KB, no PWA |

### Cloud

| Part | Does | Stack |
| --- | --- | --- |
| Admin dashboard | Exercises, question review, devices, church name, results, transcripts, downloads | Next.js App Router, server-first, Tailwind + shadcn/ui, TanStack Table, dnd-kit, React Hook Form + Zod, @react-pdf/renderer |
| Join page | Live status, Join and Join online | Next.js route, polls every 5 s |
| Question submission | Teachers' form with TV preview, drafts, own-edits | Next.js route, shared question form |
| Cloud backend | Data, admin sign-in, files, laptop API | Supabase (Postgres + RLS, Auth, Storage), SQL migrations, Next.js route handlers |

### Shared and glue

| Part | Does | Stack |
| --- | --- | --- |
| Shared rules | Scoring, ranking, validation, message formats, design tokens | Shared package in a Bun-workspaces monorepo, Zod, fully tested |
| Cloud bridge | Activation and device registration, status, download, live status, results upload | Part of the console; HTTPS |
| Packaging | One zip per OS, released automatically | Bun cross-compilation, GitHub Actions, GitHub Releases |

## 9. Minimum device requirements

### Phones (students)

| | Supported | Notes |
| --- | --- | --- |
| Android | Android 8 or newer, with Chrome updated | Samsung Internet and Opera (normal mode) also work |
| iPhone | iOS 15 or newer (iPhone 6s and newer) | Use Safari; iOS 16.4+ also keeps the screen awake |
| Not supported | Opera Mini data-saver mode, feature phones, very old browsers | They're asked to open the link in Chrome or Safari |
| Also needed | Wi-Fi on, a camera for the QR code, a charged battery | Mobile data works when joining online |

### Laptop (checked automatically at activation)

| | Minimum (refused below) | Recommended (warning below) |
| --- | --- | --- |
| Operating system | 64-bit Windows 10, macOS 12, or 64-bit Linux | Windows 11 or a recent macOS |
| Processor | 2 cores | 4 cores |
| Memory | 4 GB | 8 GB |
| Free disk | 1 GB | 2 GB |
| Display | HDMI out (or adapter) | Extended display |
| Power | 2+ hours of battery | Plugged in, with backup |

### Network

A router or access point that holds every phone at once (plan for 120+ devices), with client isolation off. Standard MTN routers allow about 32–62 devices. On first run, allow Lo! Quiz on **Private networks** when Windows Firewall asks.