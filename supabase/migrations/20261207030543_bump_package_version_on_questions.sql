-- Approved questions go into the exercise package, so changing them raises its version
-- (spec §5.3). Questions that are pending or rejected aren't in it.

create function public.bump_package_version_for_question() returns trigger
language plpgsql set search_path = '' as $$
begin
    update public.exercise set package_version = package_version + 1
    where id = coalesce(new.exercise_id, old.exercise_id);
    return null;
end;
$$;

create trigger bump_package_version_on_insert after insert on public.question
    for each row when (new.status = 'approved')
    execute function public.bump_package_version_for_question();

create trigger bump_package_version_on_delete after delete on public.question
    for each row when (old.status = 'approved')
    execute function public.bump_package_version_for_question();

-- An edit to an approved question, or one being approved or sent back.
create trigger bump_package_version_on_update after update on public.question
    for each row
    when (
        'approved' in (old.status, new.status)
        and (old.status, old.type, old.category, old.prompt, old.options, old.correct_index,
            old.time_limit_s, old.bible_ref, old.image_path, old.position)
        is distinct from
        (new.status, new.type, new.category, new.prompt, new.options, new.correct_index,
            new.time_limit_s, new.bible_ref, new.image_path, new.position)
    )
    execute function public.bump_package_version_for_question();
