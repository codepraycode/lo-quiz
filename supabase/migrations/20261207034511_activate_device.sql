-- Uses up an activation code and registers the laptop, in one transaction (spec §5.1).
-- Returns the new device's id, or null if the code is unknown, used or expired.
-- Updating the code's row locks it, so two laptops can't both use one code.
create function public.activate_device(
    p_code_hash text,
    p_name text,
    p_profile jsonb,
    p_fingerprint_hash text,
    p_credential_hash text,
    p_console_version text
) returns uuid
language plpgsql set search_path = '' as $$
declare
    code_id uuid;
    new_device uuid;
begin
    update public.activation_code set used_at = now()
    where code_hash = p_code_hash and used_at is null and expires_at > now()
    returning id into code_id;
    if code_id is null then
        return null;
    end if;

    insert into public.device
        (name, profile, fingerprint_hash, credential_hash, console_version, last_seen_at)
    values
        (p_name, p_profile, p_fingerprint_hash, p_credential_hash, p_console_version, now())
    returning id into new_device;

    update public.activation_code set device_id = new_device where id = code_id;
    return new_device;
end;
$$;

-- Only the server's secret key. Supabase grants new functions to everyone by default.
revoke execute on function public.activate_device(text, text, jsonb, text, text, text)
    from public, anon, authenticated;
grant execute on function public.activate_device(text, text, jsonb, text, text, text)
    to service_role;
