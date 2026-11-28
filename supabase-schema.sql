-- DELTA DEUTSCH ACADEMY Student Portal
-- Run this file in Supabase Dashboard > SQL Editor.
-- This schema uses RLS. Do not disable RLS or expose service_role keys in the browser.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  level text not null default 'A1',
  description text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(student_id, course_id)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  video_url text,
  pdf_url text,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  is_completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(student_id, lesson_id)
);

-- Create a student profile automatically when an Auth user is provisioned.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;

-- Helper: only academy admins can manage academic content.
create or replace function public.is_academy_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

-- Profiles: students can read/update their own profile, admins can read all.
drop policy if exists "Students read own profile" on public.profiles;
create policy "Students read own profile" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or public.is_academy_admin());

drop policy if exists "Students update own profile" on public.profiles;
create policy "Students update own profile" on public.profiles
for update to authenticated
using (id = (select auth.uid()) and role = 'student')
with check (id = (select auth.uid()) and role = 'student');

drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles
for all to authenticated
using (public.is_academy_admin())
with check (public.is_academy_admin());

-- Courses: enrolled students see published courses; admins manage all.
drop policy if exists "Students read enrolled published courses" on public.courses;
create policy "Students read enrolled published courses" on public.courses
for select to authenticated
using (
  is_published and exists (
    select 1 from public.enrollments e
    where e.course_id = courses.id and e.student_id = (select auth.uid())
  )
  or public.is_academy_admin()
);

drop policy if exists "Admins manage courses" on public.courses;
create policy "Admins manage courses" on public.courses
for all to authenticated
using (public.is_academy_admin())
with check (public.is_academy_admin());

-- Enrollments: students can read their own; admins manage enrollment.
drop policy if exists "Students read own enrollments" on public.enrollments;
create policy "Students read own enrollments" on public.enrollments
for select to authenticated
using (student_id = (select auth.uid()) or public.is_academy_admin());

drop policy if exists "Admins manage enrollments" on public.enrollments;
create policy "Admins manage enrollments" on public.enrollments
for all to authenticated
using (public.is_academy_admin())
with check (public.is_academy_admin());

-- Lessons: only students enrolled in the parent course can see published lessons.
drop policy if exists "Students read enrolled published lessons" on public.lessons;
create policy "Students read enrolled published lessons" on public.lessons
for select to authenticated
using (
  (is_published and exists (
    select 1 from public.enrollments e
    where e.course_id = lessons.course_id and e.student_id = (select auth.uid())
  ))
  or public.is_academy_admin()
);

drop policy if exists "Admins manage lessons" on public.lessons;
create policy "Admins manage lessons" on public.lessons
for all to authenticated
using (public.is_academy_admin())
with check (public.is_academy_admin());

-- Progress: each student can only read/write their own progress.
drop policy if exists "Students read own progress" on public.lesson_progress;
create policy "Students read own progress" on public.lesson_progress
for select to authenticated
using (student_id = (select auth.uid()) or public.is_academy_admin());

drop policy if exists "Students insert own progress" on public.lesson_progress;
create policy "Students insert own progress" on public.lesson_progress
for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1 from public.lessons l
    join public.enrollments e on e.course_id = l.course_id
    where l.id = lesson_id and e.student_id = (select auth.uid())
  )
);

drop policy if exists "Students update own progress" on public.lesson_progress;
create policy "Students update own progress" on public.lesson_progress
for update to authenticated
using (
  student_id = (select auth.uid())
  and exists (
    select 1 from public.lessons l
    join public.enrollments e on e.course_id = l.course_id
    where l.id = lesson_id and e.student_id = (select auth.uid())
  )
)
with check (
  student_id = (select auth.uid())
  and exists (
    select 1 from public.lessons l
    join public.enrollments e on e.course_id = l.course_id
    where l.id = lesson_id and e.student_id = (select auth.uid())
  )
);

drop policy if exists "Admins manage progress" on public.lesson_progress;
create policy "Admins manage progress" on public.lesson_progress
for all to authenticated
using (public.is_academy_admin())
with check (public.is_academy_admin());

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.courses, public.enrollments, public.lessons to authenticated;
grant select, insert, update on public.lesson_progress to authenticated;

-- IMPORTANT NEXT STEPS:
-- 1. Create student accounts manually in Supabase Authentication > Users > Add user.
-- 2. Create your own account first, then promote its profile to admin from SQL Editor:
--    update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';
-- 3. Add courses, lessons, enrollments using Table Editor while signed in as project owner/admin.
-- 4. Keep video/PDF assets in a PRIVATE Supabase Storage bucket and configure Storage RLS
--    or use short-lived signed URLs. Do not put private course files in a public bucket.
-- 5. Configure the desired 24-hour session lifetime in Supabase Auth settings. A browser timer
--    alone is not a secure server-side session-expiry control.