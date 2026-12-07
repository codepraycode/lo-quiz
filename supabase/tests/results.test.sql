begin;
select plan(13);

insert into public.exercise (id, title, exercise_date, status)
values
    ('10000000-0000-0000-0000-000000000001', 'Played', current_date, 'ready'),
    ('10000000-0000-0000-0000-000000000002', 'Another', current_date, 'ready');
insert into public.question
    (id, exercise_id, type, category, prompt, options, correct_index, status)
values (
    '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
    'true_false', 'general', 'Sky?', '["True", "False"]', 0, 'approved'
);
insert into public.device (id, name, profile, fingerprint_hash, credential_hash)
values ('30000000-0000-0000-0000-000000000001', 'Laptop', '{}', 'f', 'results-test');

create function pg_temp.upload(
    exercise uuid default '10000000-0000-0000-0000-000000000001',
    phone text default '+2348030000000',
    session uuid default '40000000-0000-0000-0000-000000000001'
) returns text language sql as $$
    select public.receive_results(
        jsonb_build_object(
            'id', session, 'exercise_id', exercise,
            'device_id', '30000000-0000-0000-0000-000000000001', 'settings', '{}'::jsonb,
            'started_at', now(), 'ended_at', now()
        ),
        jsonb_build_array(jsonb_build_object(
            'id', md5(session::text)::uuid, 'full_name', 'Test Player', 'phone', phone,
            'group_name', 'Group A', 'removed', false
        )),
        '[{"question_index": 0, "question_id": "20000000-0000-0000-0000-000000000001",
           "eligible": {}, "skipped": false}]'::jsonb,
        jsonb_build_array(jsonb_build_object(
            'participant_id', md5(session::text)::uuid, 'question_index', 0, 'option', 0,
            'is_correct', true, 'received_at', now()
        )),
        '[{"group_name": "Group A", "per_question": [1], "total": 1, "position": 1}]'::jsonb,
        '{}'::jsonb,
        'console'
    );
$$;

select throws_ok(
    $$select pg_temp.upload(phone => 'not a number')$$, '23514', null,
    'a bad row stops the upload'
);
select is((select count(*)::int from public.session), 0, 'and nothing of it is kept');

select is(
    pg_temp.upload(exercise => '10000000-0000-0000-0000-000000000009'),
    'unknown_exercise', 'an exercise the cloud has never had'
);
select is(
    pg_temp.upload(exercise => '10000000-0000-0000-0000-000000000002'),
    'unknown_question', 'a question from another exercise'
);

select is(pg_temp.upload(), 'received', 'a good upload');
select is(
    (select s.status || ' ' || e.status from public.session s
        join public.exercise e on e.id = s.exercise_id),
    'submitted played', 'the session is submitted and the exercise played'
);
select is(
    (select count(*)::int from public.participant) + (select count(*)::int from public.answer)
        + (select count(*)::int from public.group_result)
        + (select count(*)::int from public.results_upload),
    4, 'every part is stored'
);

select is(pg_temp.upload(), 'received', 'the same session again is received');
select is((select count(*)::int from public.participant), 1, 'and changes nothing');

select is(
    pg_temp.upload(session => '40000000-0000-0000-0000-000000000002'),
    'received', 'a second game of a played exercise is taken too'
);

-- Deleting a game, on request: the session row takes everything about it along.
delete from public.session where id = '40000000-0000-0000-0000-000000000001';
select is(
    (select count(*)::int from public.participant
        where session_id = '40000000-0000-0000-0000-000000000001')
        + (select count(*)::int from public.answer
            where session_id = '40000000-0000-0000-0000-000000000001')
        + (select count(*)::int from public.question_result
            where session_id = '40000000-0000-0000-0000-000000000001')
        + (select count(*)::int from public.group_result
            where session_id = '40000000-0000-0000-0000-000000000001')
        + (select count(*)::int from public.results_upload
            where session_id = '40000000-0000-0000-0000-000000000001'),
    0, 'deleting a game erases every name, number and answer of it'
);
select is(
    (select count(*)::int from public.session), 1, 'and leaves the other game alone'
);

set local role authenticated;
select throws_ok(
    $$select public.receive_results('{}', '[]', '[]', '[]', '[]', '{}', 'file')$$,
    '42501', null, 'signed-in users can''t call it'
);

select * from finish();
rollback;
