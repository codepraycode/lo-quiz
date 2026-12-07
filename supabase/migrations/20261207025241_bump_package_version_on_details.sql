-- A laptop compares package versions to know its copy is out of date (spec §5.3). Raise the
-- version when a detail that goes into the package changes, in any status: an exercise reopened
-- after being ready may already be on a laptop. Question changes are not covered here.

create function public.bump_package_version() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.package_version = old.package_version + 1;
    return new;
end;
$$;

-- Saving a form without changing anything must not raise it.
create trigger bump_package_version before update on public.exercise
    for each row
    when (
        (old.title, old.exercise_date, old.lesson_no, old.lesson_topic, old.bible_passage,
            old.memory_verse, old.group_min, old.group_max)
        is distinct from
        (new.title, new.exercise_date, new.lesson_no, new.lesson_topic, new.bible_passage,
            new.memory_verse, new.group_min, new.group_max)
    )
    execute function public.bump_package_version();
