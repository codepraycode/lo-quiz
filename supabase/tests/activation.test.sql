-- Spec §5.1: a code works once, for 15 minutes, and only the server can use it.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(7);

insert into public.activation_code (code_hash, expires_at) values
    ('good', now() + interval '15 minutes'),
    ('old', now() - interval '1 second');

create function pg_temp.activate(code text, credential text) returns uuid language sql as
    $$select public.activate_device(code, 'hall-laptop', '{}', 'fingerprint', credential, '1.0.0')$$;

set local role anon;
select throws_ok(
    $$select public.activate_device('good', 'x', '{}', 'f', 'c', 'v')$$,
    '42501', null, 'the public cannot activate'
);
set local role authenticated;
select throws_ok(
    $$select public.activate_device('good', 'x', '{}', 'f', 'c', 'v')$$,
    '42501', null, 'nor can a signed-in user, even an admin'
);

set local role service_role;
select is(pg_temp.activate('unknown', 'c1'), null, 'an unknown code does nothing');
select is(pg_temp.activate('old', 'c2'), null, 'nor does an expired one');
select isnt(pg_temp.activate('good', 'c3'), null, 'a good code makes a device');
select is(pg_temp.activate('good', 'c4'), null, 'but only once');
select results_eq(
    $$select count(*)::int, count(a.device_id)::int
        from public.device d left join public.activation_code a on a.device_id = d.id
        where d.credential_hash like 'c_'$$,
    $$values (1, 1)$$,
    'one device, linked to its code'
);

select * from finish();
rollback;
