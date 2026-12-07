-- The church name goes into every package (spec §5.3), so a laptop holding a ready exercise
-- must see that its copy is out of date when the name is set or changed.

create function public.bump_package_version_for_church_name() returns trigger
language plpgsql set search_path = '' as $$
begin
    update public.exercise set package_version = package_version + 1 where status = 'ready';
    return null;
end;
$$;

create trigger bump_package_version_on_church_name_insert after insert on public.branding
    for each row execute function public.bump_package_version_for_church_name();

-- Saving the form without changing anything must not raise it.
create trigger bump_package_version_on_church_name_update after update on public.branding
    for each row when (old.church_name is distinct from new.church_name)
    execute function public.bump_package_version_for_church_name();
