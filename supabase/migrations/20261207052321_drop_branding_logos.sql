-- The RCCG and YAYA logos are built into the screens, so only the church name is stored.

alter table public.branding
    drop column logo_path,
    drop column logo_wide_path;

-- Nobody may use the old `branding` bucket any more. Supabase doesn't allow deleting a bucket in
-- SQL, so remove the empty bucket in the dashboard, under Storage.
drop policy admin_files on storage.objects;
create policy admin_files on storage.objects for all to authenticated
    using (bucket_id = 'question-images' and (select public.is_admin()))
    with check (bucket_id = 'question-images' and (select public.is_admin()));
