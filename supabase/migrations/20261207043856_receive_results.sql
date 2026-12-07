-- Stores one finished session, all or nothing (spec §5.4). The server has already re-checked
-- the scores. Sending the same session again changes nothing.
create function public.receive_results(
    p_session jsonb,
    p_participants jsonb,
    p_questions jsonb,
    p_answers jsonb,
    p_groups jsonb,
    p_payload jsonb,
    p_source text
) returns text
language plpgsql set search_path = '' as $$
declare
    v_session uuid := (p_session ->> 'id')::uuid;
    v_exercise uuid := (p_session ->> 'exercise_id')::uuid;
begin
    -- Two copies arriving together: the second waits, then finds the first.
    perform pg_advisory_xact_lock(hashtextextended(v_session::text, 0));
    if exists (select 1 from public.results_upload u where u.session_id = v_session) then
        return 'received';
    end if;

    if not exists (select 1 from public.exercise e where e.id = v_exercise) then
        return 'unknown_exercise';
    end if;
    if exists (
        select 1 from jsonb_to_recordset(p_questions) as q (question_id uuid)
        where not exists (
            select 1 from public.question stored
            where stored.id = q.question_id and stored.exercise_id = v_exercise
        )
    ) then
        return 'unknown_question';
    end if;
    -- The session may already be there from when the lobby opened.
    if exists (
        select 1 from public.session s where s.id = v_session and s.exercise_id <> v_exercise
    ) then
        return 'wrong_exercise';
    end if;

    insert into public.session
        (id, exercise_id, device_id, status, settings, started_at, ended_at)
    values (
        v_session,
        v_exercise,
        (p_session ->> 'device_id')::uuid,
        'submitted',
        p_session -> 'settings',
        (p_session ->> 'started_at')::timestamptz,
        (p_session ->> 'ended_at')::timestamptz
    )
    on conflict (id) do update set
        status = 'submitted',
        settings = excluded.settings,
        started_at = excluded.started_at,
        ended_at = excluded.ended_at;

    insert into public.participant (id, session_id, full_name, phone, group_name, removed)
    select p.id, v_session, p.full_name, p.phone, p.group_name, p.removed
    from jsonb_to_recordset(p_participants)
        as p (id uuid, full_name text, phone text, group_name text, removed boolean);

    insert into public.question_result
        (session_id, question_index, question_id, eligible, skipped)
    select v_session, q.question_index, q.question_id, q.eligible, q.skipped
    from jsonb_to_recordset(p_questions)
        as q (question_index int, question_id uuid, eligible jsonb, skipped boolean);

    insert into public.answer
        (session_id, participant_id, question_index, option, is_correct, received_at)
    select v_session, a.participant_id, a.question_index, a.option, a.is_correct, a.received_at
    from jsonb_to_recordset(p_answers) as a (
        participant_id uuid, question_index int, option int, is_correct boolean,
        received_at timestamptz
    );

    insert into public.group_result (session_id, group_name, per_question, total, position)
    select v_session, g.group_name, g.per_question, g.total, g.position
    from jsonb_to_recordset(p_groups)
        as g (group_name text, per_question jsonb, total numeric, position int);

    insert into public.results_upload (session_id, payload, source)
    values (v_session, p_payload, p_source);

    update public.exercise set status = 'played' where id = v_exercise and status = 'ready';
    return 'received';
end;
$$;

-- Only the server's secret key. Supabase grants new functions to everyone by default.
revoke execute on function
    public.receive_results(jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, text)
    from public, anon, authenticated;
grant execute on function
    public.receive_results(jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, text)
    to service_role;
