-- Spec §5.3: changing an exercise's details raises its package version.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(5);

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

update public.exercise set status = 'ready', submission_cutoff = now()
    where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
select is(pg_temp.version(), 3, 'what stays out of the package does not');

select * from finish();
rollback;
