# Lo! Quiz — Entity relationship diagram

Version 1.0 (draft) · 6 December 2026

[TOC]

## About this draft

This is the planned cloud database (Supabase Postgres). Once the migrations exist, Supabase's schema visualiser becomes the source of truth and this page should be replaced with an export from it. The laptop's local SQLite storage is listed at the end.

Conventions: `uuid` primary keys, `timestamptz` for times, `snake_case` names, row-level security on every table.

## Cloud database

```mermaid
erDiagram
    auth_users ||--|| admin_profile : "is"
    admin_profile ||--o{ exercise : "creates"
    admin_profile ||--o{ activation_code : "generates"
    exercise ||--o{ question : "contains"
    exercise ||--o{ session : "played as"
    device ||--o{ session : "runs"
    activation_code |o--o| device : "activated"
    session ||--o{ participant : "registers"
    session ||--o{ question_result : "plays"
    question ||--o{ question_result : "played in"
    session ||--o{ answer : "collects"
    participant ||--o{ answer : "gives"
    session ||--o{ group_result : "scores"
    session ||--o| results_upload : "uploads"

    auth_users {
        uuid id PK
        text email
    }
    admin_profile {
        uuid user_id PK
        text name
        timestamptz created_at
    }
    branding {
        int id PK
        text church_name
        timestamptz updated_at
    }
    exercise {
        uuid id PK
        text title
        date exercise_date
        int lesson_no
        text lesson_topic
        text bible_passage
        text memory_verse
        text status
        text submission_token
        timestamptz submission_cutoff
        int group_min
        int group_max
        int package_version
        uuid created_by FK
        timestamptz created_at
    }
    question {
        uuid id PK
        uuid exercise_id FK
        text type
        text category
        text prompt
        jsonb options
        int correct_index
        int time_limit_s
        text bible_ref
        text image_path
        text status
        int position
        text submitter_name
        text submitter_phone
        text edit_key_hash
        timestamptz created_at
        timestamptz updated_at
    }
    activation_code {
        uuid id PK
        text code_hash
        timestamptz expires_at
        timestamptz used_at
        uuid device_id FK
        uuid created_by FK
    }
    device {
        uuid id PK
        text name
        jsonb profile
        text fingerprint_hash
        text credential_hash
        text status
        text console_version
        timestamptz last_seen_at
        timestamptz created_at
    }
    session {
        uuid id PK
        uuid exercise_id FK
        uuid device_id FK
        text status
        jsonb settings
        jsonb live_state
        timestamptz last_heartbeat_at
        timestamptz started_at
        timestamptz ended_at
    }
    participant {
        uuid id PK
        uuid session_id FK
        text full_name
        text phone
        text group_name
        bool removed
    }
    question_result {
        uuid session_id PK
        int question_index PK
        uuid question_id FK
        jsonb eligible
        bool skipped
    }
    answer {
        uuid session_id PK
        uuid participant_id PK
        int question_index PK
        int option
        bool is_correct
        timestamptz received_at
    }
    group_result {
        uuid session_id PK
        text group_name PK
        jsonb per_question
        numeric total
        int position
    }
    submission_attempt {
        text link
        text kind
        timestamptz at
    }
    results_upload {
        uuid session_id PK
        jsonb payload
        text source
        timestamptz received_at
    }
```

## Tables

| Table | Holds | Notes |
| --- | --- | --- |
| `auth_users` | Supabase's built-in users (`auth.users`) | Admins only; sign-ups disabled |
| `admin_profile` | Who is an admin | A user without a row here has no access |
| `branding` | Church name | Single row (`id = 1`) |
| `exercise` | Quizzes | `status`: draft, collecting, ready, played, archived |
| `question` | Questions per exercise | `status`: pending, approved, rejected; `options` is a JSON array of 2–4 strings; `correct_index` empty for polls |
| `submission_attempt` | Recent questions and uploads per submission link | Only for rate limits: no key to any table, rows kept a day |
| `activation_code` | One-time laptop codes | Only the hash is stored; single use, 15 minutes |
| `device` | Activated laptops | `status`: active, revoked; `profile` holds OS, CPU, cores, memory, disk |
| `session` | Live runs of an exercise | `status`: live, ended, submitted; `live_state` feeds the join page; one live session per exercise |
| `participant` | Students in a session | Phone unique per session; group stored by name |
| `question_result` | Each question as played | `eligible`: participant → group at opening |
| `answer` | Each answer | One per participant per question |
| `group_result` | Each group's scores and position | Re-checked against answers on upload |
| `results_upload` | The raw uploaded record | `source`: console or file; one per session |

## Key constraints

- The diagram marks one key per column for compatibility with older Mermaid versions. In full: `admin_profile.user_id` is both the primary key and a foreign key to `auth.users`; `question_result`, `answer` and `group_result` have composite primary keys made of the columns marked PK, and their `session_id` and `participant_id` are also foreign keys.
- Unique: `exercise.submission_token`, `activation_code.code_hash`, `device.credential_hash`.
- `question.exercise_id` → `exercise.id`, deleting an exercise deletes its questions.
- `session.exercise_id` → `exercise.id`; `session.device_id` → `device.id`.
- Partial unique index: one `session` with `status = 'live'` per `exercise_id`.
- Unique (`session_id`, `phone`) on `participant`.
- `answer` primary key (`session_id`, `participant_id`, `question_index`) enforces one answer per question.
- `answer` (`session_id`, `question_index`) → `question_result`.
- Deleting a session (or its exercise's results) deletes its participants, answers, question results, group results and upload.

## Storage buckets

| Bucket | Holds | Access |
| --- | --- | --- |
| `question-images` | Question images | Private; signed upload and download URLs |

## Laptop storage (SQLite)

| Table | Holds |
| --- | --- |
| `setting` | Device id, credential, last status check, cloud URL |
| `package` | Downloaded exercise packages and their image files |
| `event` | Every accepted action of the current session, in order (for crash recovery) |
| `submission` | The pending results record, attempts, last error |