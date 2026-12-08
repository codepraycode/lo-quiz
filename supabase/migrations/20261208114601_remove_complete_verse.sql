-- "Complete the verse" played exactly like multiple choice, so the type is gone (spec §2.2).
-- Existing questions become multiple choice and keep the 25 seconds they had by default.
update public.question
set type = 'multiple_choice', time_limit_s = coalesce(time_limit_s, 25)
where type = 'complete_verse';

alter table public.question drop constraint question_type_check;
alter table public.question add constraint question_type_check
    check (type in ('multiple_choice', 'true_false', 'poll'));
