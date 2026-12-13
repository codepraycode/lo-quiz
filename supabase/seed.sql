-- Sample data for development. Only applied when you ask: `db:push --include-seed` or `db:reset`.
-- No accounts here: this repository is public. Create your admin with `bun run admin:create`.

insert into public.branding (church_name) values ('Sample Parish');

insert into public.exercise (
    id, title, exercise_date, lesson_no, lesson_topic, bible_passage, status
) values (
    '22222222-2222-2222-2222-222222222222',
    'Sample exercise', current_date, 1, 'Faith and works', 'James 2:14-26', 'ready'
);

insert into public.question (
    exercise_id, type, category, prompt, options, correct_index, bible_ref, status, position
) values
    ('22222222-2222-2222-2222-222222222222', 'multiple_choice', 'general',
        'Who succeeded Moses as leader of Israel?',
        '["Aaron", "Joshua", "Caleb", "Samuel"]', 1, 'Joshua 1:1-2', 'approved', 1),
    ('22222222-2222-2222-2222-222222222222', 'true_false', 'teaching',
        'Faith without works is dead.', '["True", "False"]', 0, 'James 2:26', 'approved', 2),
    ('22222222-2222-2222-2222-222222222222', 'multiple_choice', 'memory_verse',
        'This book of the law shall not depart out of thy ___',
        '["mouth", "heart", "house", "hand"]', 0, 'Joshua 1:8', 'approved', 3),
    ('22222222-2222-2222-2222-222222222222', 'poll', 'application',
        'Which of these do you most need to grow in?',
        '["Faith", "Patience", "Love", "Self-control"]', null, null, 'approved', 4);
