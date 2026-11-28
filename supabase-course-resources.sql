-- DELTA DEUTSCH ACADEMY — COURSE RESOURCE CATALOG
-- Run after supabase-storage-setup.sql in Supabase SQL Editor.

create table if not exists public.course_resources (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  category text not null check (category in ('app','book','practice','exam')),
  storage_path text not null,
  description text,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(course_id, storage_path)
);

alter table public.course_resources enable row level security;

drop policy if exists "DDA students read published enrolled resources" on public.course_resources;
create policy "DDA students read published enrolled resources"
on public.course_resources for select to authenticated
using (
  public.is_academy_admin()
  or (
    is_published
    and exists (
      select 1 from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.course_id = course_resources.course_id
        and e.student_id = (select auth.uid())
        and c.is_published = true
    )
  )
);

drop policy if exists "DDA admins manage course resources" on public.course_resources;
create policy "DDA admins manage course resources"
on public.course_resources for all to authenticated
using (public.is_academy_admin())
with check (public.is_academy_admin());

-- Table privileges are granted to authenticated users; RLS policies above
-- restrict INSERT/UPDATE/DELETE to academy admins only.
grant select, insert, update, delete on public.course_resources to authenticated;
