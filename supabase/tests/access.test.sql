-- Spec §9: the public can't read any table; admins can. Run with `bun run db:test`.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(7);

insert into auth.users (id, email) values
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'test-admin@example.com'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'test-stranger@example.com');
insert into public.admin_profile (user_id, name)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Test admin');
insert into public.exercise (title, exercise_date) values ('Access test', current_date);

select is(
    (select count(*)::int from pg_class
        where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity),
    0,
    'every public table has row level security'
);
select is(
    (select count(*)::int from pg_class
        where relnamespace = 'public'::regnamespace and relkind = 'r'
            and has_table_privilege('anon', oid, 'select, insert, update, delete')),
    0,
    'the public has no privileges on any table'
);

set local role anon;
select throws_ok('select * from public.exercise', '42501', null, 'the public cannot read');

set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"}';
select is_empty('select * from public.exercise', 'a signed-in non-admin sees nothing');
select throws_ok(
    $$insert into public.admin_profile (user_id, name)
        values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'me')$$,
    '42501', null, 'a non-admin cannot make themselves an admin'
);

set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}';
select isnt_empty('select * from public.exercise', 'an admin can read');
select lives_ok(
    $$update public.exercise set title = 'Renamed' where title = 'Access test'$$,
    'an admin can write'
);

select * from finish();
rollback;
