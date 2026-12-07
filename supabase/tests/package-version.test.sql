-- Spec §5.3: changing an exercise's details or approved questions raises its package version.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(11);

insert into public.exercise (id, title, exercise_date)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Version test', '2026-12-13');

create function pg_temp.version() returns int language sql as
    $$select package_version from public.exercise
        where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$;

update public.exercise set title = 'Renamed'
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is(pg_temp.version(), 1, 'a changed title raises it');

-- From nothing to something: `<>` would miss this.
update public.exercise set lesson_no = 14
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is(pg_temp.version(), 2, 'filling in an empty detail raises it');

update public.exercise set group_max = 8
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is(pg_temp.version(), 3, 'a changed group limit raises it');

update public.exercise set title = 'Renamed', lesson_no = 14, group_max = 8
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is(pg_temp.version(), 3, 'saving the same details does not');

-- Becoming ready does raise it: see review.test.sql.
update public.exercise set status = 'collecting', submission_cutoff = now()
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is(pg_temp.version(), 3, 'what stays out of the package does not');

-- Questions. The version is 3 here.
insert into public.question (id, exercise_id, type, category, prompt, options, correct_index)
values ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'true_false', 'general', 'Pending?', '["True", "False"]', 0);
select is(pg_temp.version(), 3, 'a pending question does not raise it');

update public.question set prompt = 'Still pending?'
    where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is(pg_temp.version(), 3, 'nor does editing it');

update public.question set status = 'approved'
    where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is(pg_temp.version(), 4, 'approving it does');

update public.question set prompt = 'Approved and changed?'
    where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is(pg_temp.version(), 5, 'editing an approved question does');

update public.question set prompt = 'Approved and changed?', submitter_name = 'Someone'
    where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is(pg_temp.version(), 5, 'saving it unchanged does not');

delete from public.question where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
select is(pg_temp.version(), 6, 'removing an approved question does');

select * from finish();
rollback;
