-- Spec §6.3: a link takes only so many questions and pictures a minute and a day.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);

create function pg_temp.take(link text, kind text default 'question') returns boolean
language sql as $$select public.take_submission_slot(link, kind, 2, 3)$$;

set local role anon;
select throws_ok(
    $$select public.take_submission_slot('a', 'question', 2, 3)$$,
    '42501', null, 'the public cannot use up a link'
);

set local role service_role;
select ok(pg_temp.take('a') and pg_temp.take('a'), 'up to the minute limit');
select ok(not pg_temp.take('a'), 'then no more');
select ok(pg_temp.take('a', 'upload'), 'pictures are counted apart');
select ok(pg_temp.take('b'), 'so is another link');

update public.submission_attempt set at = now() - interval '2 minutes';
select ok(pg_temp.take('a'), 'a minute later there is room');
update public.submission_attempt set at = now() - interval '2 minutes';
select ok(not pg_temp.take('a'), 'until the day limit');

update public.submission_attempt set at = now() - interval '25 hours';
select ok(pg_temp.take('a'), 'which lasts a day');

select * from finish();
rollback;
