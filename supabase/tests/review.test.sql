-- Domain model: a ready exercise needs an approved question; approved questions have an order.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(12);

insert into auth.users (id, email)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'test-admin@example.com');
insert into public.admin_profile (user_id, name)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Test admin');
insert into public.exercise (id, title, exercise_date)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Review test', '2026-12-13');
insert into public.question
    (id, exercise_id, type, category, prompt, options, correct_index, status, position)
select id::uuid, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'true_false', 'general', prompt,
    '["True", "False"]', 0, status, position
from (values
    ('11111111-1111-1111-1111-111111111111', 'One', 'pending', 1),
    ('22222222-2222-2222-2222-222222222222', 'Two', 'pending', 2)
) as q (id, prompt, status, position);

-- As an admin from here, as the dashboard is.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}';

select throws_ok(
    $$update public.exercise set status = 'ready'
        where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$,
    '23514', null, 'cannot be ready without an approved question'
);

update public.question set status = 'approved'
    where exercise_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
create temporary table before as
    select package_version as version from public.exercise
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select lives_ok(
    $$update public.exercise set status = 'ready'
        where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$,
    'with one it can'
);
select is(
    (select package_version from public.exercise
        where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
    (select version + 1 from before),
    'becoming ready raises the package version'
);

select lives_ok(
    $$update public.question set status = 'pending'
        where id = '11111111-1111-1111-1111-111111111111'$$,
    'one of two approved questions can be sent back'
);
select throws_ok(
    $$update public.question set status = 'pending'
        where id = '22222222-2222-2222-2222-222222222222'$$,
    '23514', null, 'the last one cannot, while ready'
);
select throws_ok(
    $$delete from public.question where id = '22222222-2222-2222-2222-222222222222'$$,
    '23514', null, 'nor can it be removed'
);
update public.question set status = 'approved'
    where id = '11111111-1111-1111-1111-111111111111';

select lives_ok(
    $$select public.reorder_questions('cccccccc-cccc-cccc-cccc-cccccccccccc',
        array['22222222-2222-2222-2222-222222222222',
              '11111111-1111-1111-1111-111111111111']::uuid[])$$,
    'an admin can reorder'
);
select results_eq(
    $$select prompt from public.question
        where exercise_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' order by position$$,
    $$values ('Two'), ('One')$$,
    'in the order given'
);
select throws_ok(
    $$select public.reorder_questions('cccccccc-cccc-cccc-cccc-cccccccccccc',
        array['22222222-2222-2222-2222-222222222222']::uuid[])$$,
    '23514', null, 'a list that misses a question is refused'
);
select throws_ok(
    $$select public.reorder_questions('cccccccc-cccc-cccc-cccc-cccccccccccc',
        array['22222222-2222-2222-2222-222222222222',
              '22222222-2222-2222-2222-222222222222']::uuid[])$$,
    '23514', null, 'so is one that repeats a question'
);

select lives_ok(
    $$delete from public.exercise where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$,
    'a ready exercise can still be deleted with its questions'
);

set local role anon;
select throws_ok(
    $$select public.reorder_questions('cccccccc-cccc-cccc-cccc-cccccccccccc', array[]::uuid[])$$,
    '42501', null, 'the public cannot reorder'
);

select * from finish();
rollback;
