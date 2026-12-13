-- A revoked laptop stays revoked.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(3);

insert into public.device (id, name, profile, fingerprint_hash, credential_hash, status)
values
    ('50000000-0000-0000-0000-000000000001', 'Gone', '{}', 'f1', 'c1', 'revoked'),
    ('50000000-0000-0000-0000-000000000002', 'Fine', '{}', 'f2', 'c2', 'active');

select throws_ok(
    $$update public.device set status = 'active' where id = '50000000-0000-0000-0000-000000000001'$$,
    'P0001', 'A revoked laptop cannot be enabled again', 'a revoked laptop cannot be enabled'
);
select lives_ok(
    $$update public.device set name = 'Renamed' where id = '50000000-0000-0000-0000-000000000001'$$,
    'but it can still be updated otherwise'
);
select lives_ok(
    $$update public.device set status = 'revoked' where id = '50000000-0000-0000-0000-000000000002'$$,
    'and an active one can be revoked'
);

select * from finish();
rollback;
