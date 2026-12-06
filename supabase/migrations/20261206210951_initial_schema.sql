-- Cloud schema. See docs/entity-relationship-diagram.md and docs/technical-spec.md §7.
-- Every table has row level security: admins have full access, the public has none.

create table public.admin_profile (
    user_id uuid primary key references auth.users (id) on delete cascade,
    name text not null,
    created_at timestamptz not null default now()
);

create table public.branding (
    id int primary key default 1 check (id = 1),
    church_name text not null,
    logo_path text,
    logo_wide_path text,
    updated_at timestamptz not null default now()
);

create table public.exercise (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    exercise_date date not null,
    lesson_no int,
    lesson_topic text,
    bible_passage text,
    memory_verse text,
    status text not null default 'draft'
        check (status in ('draft', 'collecting', 'ready', 'played', 'archived')),
    submission_token text not null unique
        default encode(extensions.gen_random_bytes(18), 'hex'),
    submission_cutoff timestamptz,
    group_min int not null default 2,
    group_max int not null default 20,
    package_version int not null default 0,
    created_by uuid references public.admin_profile (user_id) on delete set null,
    created_at timestamptz not null default now(),
    check (group_min >= 1 and group_max >= group_min)
);

create table public.question (
    id uuid primary key default gen_random_uuid(),
    exercise_id uuid not null references public.exercise (id) on delete cascade,
    type text not null
        check (type in ('multiple_choice', 'true_false', 'complete_verse', 'poll')),
    category text not null
        check (category in ('memory_verse', 'bible_passage', 'teaching', 'application', 'general')),
    prompt text not null check (char_length(prompt) between 1 and 160),
    options jsonb not null check (
        case
            when jsonb_typeof(options) = 'array' then jsonb_array_length(options) between 2 and 4
            else false
        end
    ),
    correct_index int,
    time_limit_s int check (time_limit_s between 5 and 120),
    bible_ref text check (char_length(bible_ref) <= 40),
    image_path text,
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    position int,
    submitter_name text,
    submitter_phone text check (submitter_phone ~ '^\+234[789][01][0-9]{8}$'),
    edit_key_hash text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    -- Polls have no correct answer. Every other type has exactly one.
    check (
        case
            when type = 'poll' then correct_index is null
            else correct_index is not null
                and correct_index >= 0
                and correct_index < jsonb_array_length(options)
        end
    )
);
create index on public.question (exercise_id);

create table public.device (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    profile jsonb not null,
    fingerprint_hash text not null,
    credential_hash text not null unique,
    status text not null default 'active' check (status in ('active', 'revoked')),
    console_version text,
    last_seen_at timestamptz,
    created_at timestamptz not null default now()
);

create table public.activation_code (
    id uuid primary key default gen_random_uuid(),
    code_hash text not null unique,
    expires_at timestamptz not null,
    used_at timestamptz,
    device_id uuid references public.device (id) on delete set null,
    created_by uuid references public.admin_profile (user_id) on delete set null
);

create table public.session (
    id uuid primary key default gen_random_uuid(),
    exercise_id uuid not null references public.exercise (id),
    device_id uuid not null references public.device (id),
    status text not null default 'live' check (status in ('live', 'ended', 'submitted')),
    settings jsonb not null,
    live_state jsonb,
    last_heartbeat_at timestamptz,
    started_at timestamptz not null default now(),
    ended_at timestamptz
);
create index on public.session (exercise_id);
create index on public.session (device_id);
create unique index one_live_session_per_exercise
    on public.session (exercise_id) where status = 'live';

create table public.participant (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references public.session (id) on delete cascade,
    full_name text not null check (char_length(full_name) between 2 and 60),
    phone text not null check (phone ~ '^\+234[789][01][0-9]{8}$'),
    group_name text check (char_length(group_name) <= 24),
    removed boolean not null default false,
    unique (session_id, phone),
    unique (session_id, id)
);

create table public.question_result (
    session_id uuid not null references public.session (id) on delete cascade,
    question_index int not null check (question_index >= 0),
    question_id uuid not null references public.question (id),
    eligible jsonb not null,
    skipped boolean not null default false,
    primary key (session_id, question_index)
);

create table public.answer (
    session_id uuid not null,
    participant_id uuid not null,
    question_index int not null,
    option int not null check (option between 0 and 3),
    is_correct boolean,
    received_at timestamptz not null,
    primary key (session_id, participant_id, question_index),
    -- The participant must belong to the same session.
    foreign key (session_id, participant_id)
        references public.participant (session_id, id) on delete cascade,
    foreign key (session_id, question_index)
        references public.question_result (session_id, question_index) on delete cascade
);

create table public.group_result (
    session_id uuid not null references public.session (id) on delete cascade,
    group_name text not null,
    per_question jsonb not null,
    total numeric not null,
    position int not null,
    primary key (session_id, group_name)
);

create table public.results_upload (
    session_id uuid primary key references public.session (id) on delete cascade,
    payload jsonb not null,
    source text not null check (source in ('console', 'file')),
    received_at timestamptz not null default now()
);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.updated_at = now();
    return new;
end;
$$;
create trigger set_updated_at before update on public.question
    for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.branding
    for each row execute function public.set_updated_at();

-- Access ---------------------------------------------------------------------

-- security definer: reads admin_profile without recursing into its own policy.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.admin_profile where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

do $$
declare
    t text;
begin
    foreach t in array array[
        'admin_profile', 'branding', 'exercise', 'question', 'device', 'activation_code',
        'session', 'participant', 'question_result', 'answer', 'group_result', 'results_upload'
    ]
    loop
        execute format('alter table public.%I enable row level security', t);
        execute format('revoke all on public.%I from anon, authenticated', t);
        execute format(
            'grant select, insert, update, delete on public.%I to authenticated, service_role', t
        );
        execute format(
            'create policy admin_all on public.%I for all to authenticated '
            'using ((select public.is_admin())) with check ((select public.is_admin()))',
            t
        );
    end loop;
end;
$$;

-- Storage: private buckets, reached through signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
    ('branding', 'branding', false, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
    ('question-images', 'question-images', false, 1048576,
        array['image/png', 'image/jpeg', 'image/webp']);

create policy admin_files on storage.objects for all to authenticated
    using (bucket_id in ('branding', 'question-images') and (select public.is_admin()))
    with check (bucket_id in ('branding', 'question-images') and (select public.is_admin()));
