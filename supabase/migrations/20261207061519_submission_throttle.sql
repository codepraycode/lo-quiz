-- Slows down whoever holds a submission link (spec §6.3). Counted per link, because phone
-- numbers aren't verified, so a new link starts a fresh count. Nothing here says who sent what.
create table public.submission_attempt (
    link text not null,
    kind text not null check (kind in ('question', 'upload')),
    at timestamptz not null default now()
);
create index on public.submission_attempt (link, kind, at);
-- No policies: only the server's secret key reaches this table.
alter table public.submission_attempt enable row level security;
revoke all on public.submission_attempt from anon, authenticated;

-- Counts one attempt, unless the link has already had its share. Server functions don't share
-- memory, so the database does the counting.
create function public.take_submission_slot(
    p_link text,
    p_kind text,
    p_per_minute int,
    p_per_day int
) returns boolean
language plpgsql set search_path = '' as $$
begin
    -- Requests arriving together take turns, so they can't all see room for one more.
    perform pg_advisory_xact_lock(hashtextextended(p_link, 1));
    delete from public.submission_attempt a where a.at < now() - interval '1 day';

    if (select count(*) >= p_per_day
            or count(*) filter (where a.at > now() - interval '1 minute') >= p_per_minute
        from public.submission_attempt a
        where a.link = p_link and a.kind = p_kind)
    then
        return false;
    end if;

    insert into public.submission_attempt (link, kind) values (p_link, p_kind);
    return true;
end;
$$;

-- Only the server's secret key. Supabase grants new functions to everyone by default.
revoke execute on function public.take_submission_slot(text, text, int, int)
    from public, anon, authenticated;
grant execute on function public.take_submission_slot(text, text, int, int) to service_role;
