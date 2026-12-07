-- Reviewing, ordering and marking an exercise ready.

-- Marking ready raises the package version (docs/system-architecture.md §5.2).
create trigger bump_package_version_on_ready before update on public.exercise
    for each row when (new.status = 'ready' and old.status <> 'ready')
    execute function public.bump_package_version();

-- A ready exercise always has an approved question: from becoming ready…
create function public.require_approved_question() returns trigger
language plpgsql set search_path = '' as $$
begin
    if not exists (
        select 1 from public.question where exercise_id = new.id and status = 'approved'
    ) then
        raise exception 'a ready exercise needs an approved question'
            using errcode = 'check_violation';
    end if;
    return new;
end;
$$;
create trigger require_approved_question before update on public.exercise
    for each row when (new.status = 'ready' and old.status <> 'ready')
    execute function public.require_approved_question();

-- …to the last one being sent back or removed.
create function public.keep_one_approved_question() returns trigger
language plpgsql set search_path = '' as $$
begin
    if exists (select 1 from public.exercise where id = old.exercise_id and status = 'ready')
        and not exists (
            select 1 from public.question
            where exercise_id = old.exercise_id and status = 'approved'
        )
    then
        raise exception 'a ready exercise needs an approved question'
            using errcode = 'check_violation';
    end if;
    return null;
end;
$$;
create trigger keep_one_approved_question_on_update after update of status on public.question
    for each row when (old.status = 'approved' and new.status <> 'approved')
    execute function public.keep_one_approved_question();
create trigger keep_one_approved_question_on_delete after delete on public.question
    for each row when (old.status = 'approved')
    execute function public.keep_one_approved_question();

-- Numbers an exercise's approved questions in the order given, all or nothing. The list must
-- be exactly those questions, so an out-of-date page can't scramble the order.
-- Runs as the caller, so row level security applies.
create function public.reorder_questions(exercise uuid, question_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
begin
    if (
        select array_agg(q.id order by q.id) from public.question q
        where q.exercise_id = exercise and q.status = 'approved'
    ) is distinct from (
        select array_agg(given order by given) from unnest(question_ids) as given
    ) then
        raise exception 'the approved questions have changed' using errcode = 'check_violation';
    end if;

    update public.question q set position = wanted.position
    from unnest(question_ids) with ordinality as wanted (id, position)
    where q.id = wanted.id and q.position is distinct from wanted.position;
end;
$$;
revoke execute on function public.reorder_questions(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_questions(uuid, uuid[]) to authenticated, service_role;
