-- Setting or changing the church name tells laptops their ready exercises are out of date.
begin;
select plan(4);

delete from public.branding;
insert into public.exercise (id, title, exercise_date)
values
    ('99999999-0000-0000-0000-000000000001', 'Ready one', current_date),
    ('99999999-0000-0000-0000-000000000002', 'Draft one', current_date);
insert into public.question (exercise_id, type, category, prompt, options, correct_index, status)
values (
    '99999999-0000-0000-0000-000000000001', 'true_false', 'general', 'A question?',
    '["True", "False"]', 0, 'approved'
);
update public.exercise set status = 'ready' where id = '99999999-0000-0000-0000-000000000001';

create temporary table before as select id, package_version from public.exercise;
create function pg_temp.raised(n int) returns int language sql as $$
    select e.package_version - b.package_version from public.exercise e join before b using (id)
    where e.id = ('99999999-0000-0000-0000-00000000000' || n)::uuid
$$;

insert into public.branding (church_name) values ('First name');
select is(pg_temp.raised(1), 1, 'setting the name raises a ready exercise');

update public.branding set church_name = 'First name';
select is(pg_temp.raised(1), 1, 'saving the same name raises nothing');

update public.branding set church_name = 'Second name';
select is(pg_temp.raised(1), 2, 'changing the name raises it');
select is(pg_temp.raised(2), 0, 'a draft is left alone');

select * from finish();
rollback;
