-- A revoked laptop stays revoked: nothing, not even an admin, can make it active again.
-- To use that computer again is not possible; the cloud also refuses to activate it (spec §5.1).
create function public.keep_revoked() returns trigger
language plpgsql set search_path = '' as $$
begin
    if old.status = 'revoked' and new.status <> 'revoked' then
        raise exception 'A revoked laptop cannot be enabled again';
    end if;
    return new;
end;
$$;

create trigger keep_revoked before update on public.device
    for each row execute function public.keep_revoked();
