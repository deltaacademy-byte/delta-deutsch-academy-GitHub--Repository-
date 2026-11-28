-- DELTA DEUTSCH ACADEMY — PRIVATE LEARNING CONTENT STORAGE
-- Run AFTER supabase-schema.sql in Supabase SQL Editor.
-- Files must be uploaded under: <course_uuid>/<category>/<filename>.html
-- Example: 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/apps/a1-smart-drill.html
--
-- IMPORTANT:
-- - This creates a PRIVATE bucket. Do not switch it to public.
-- - Students can read only files belonging to a published course they are enrolled in.
-- - Academy admins can upload, update, read and delete files.
-- - The dashboard should create short-lived signed URLs after authentication.
-- - A signed URL is a bearer link until it expires. Use a short expiry (e.g. 300 seconds).
-- - This protects delivery, not copying: a student who can open an HTML app can still save
--   its source. Do not store secrets or sensitive student records inside HTML files.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dda-learning-content',
  'dda-learning-content',
  false,
  5242880,
  array['text/html', 'text/css', 'application/javascript', 'text/javascript', 'image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Remove only policies owned by this setup script, so rerunning is safe.
drop policy if exists "DDA admins read learning files" on storage.objects;
drop policy if exists "DDA enrolled students read course files" on storage.objects;
drop policy if exists "DDA admins upload learning files" on storage.objects;
drop policy if exists "DDA admins update learning files" on storage.objects;
drop policy if exists "DDA admins delete learning files" on storage.objects;

create policy "DDA admins read learning files"
on storage.objects for select to authenticated
using (
  bucket_id = 'dda-learning-content'
  and (select public.is_academy_admin())
);

create policy "DDA enrolled students read course files"
on storage.objects for select to authenticated
using (
  bucket_id = 'dda-learning-content'
  and exists (
    select 1
    from public.enrollments e
    join public.courses c on c.id = e.course_id
    where e.student_id = (select auth.uid())
      and c.is_published = true
      and e.course_id::text = (storage.foldername(name))[1]
  )
);

create policy "DDA admins upload learning files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dda-learning-content'
  and (select public.is_academy_admin())
);

create policy "DDA admins update learning files"
on storage.objects for update to authenticated
using (
  bucket_id = 'dda-learning-content'
  and (select public.is_academy_admin())
)
with check (
  bucket_id = 'dda-learning-content'
  and (select public.is_academy_admin())
);

create policy "DDA admins delete learning files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'dda-learning-content'
  and (select public.is_academy_admin())
);

-- Suggested storage object paths for the current A1 course:
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/apps/german-a1-learning-system.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/apps/german-learning-system.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/books/german-a1-master-book.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/books/a1-vocabulary-book.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/books/a1-master-wordbook-800.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/apps/a1-smart-wordbook.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/practice/a1-smart-drill.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/practice/a1-speaking-studio.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/practice/email-writing-studio-pro.html
-- 9bbf8f67-a379-4e22-8fe1-b58d86fc831c/exams/a1-model-exam.html
