-- Run this whole file in Supabase Dashboard > SQL Editor.
-- Private bucket + Row Level Security ensure only approved documents are downloadable.
create table if not exists public.assignments (
  id uuid primary key,
  title text not null check (char_length(title) between 3 and 120),
  course text not null,
  semester text not null,
  assignment_type text not null,
  description text default '',
  file_path text not null unique,
  original_filename text not null,
  author_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.assignments enable row level security;

-- Public visitors can see approved metadata only.
drop policy if exists "Public reads approved assignments" on public.assignments;
create policy "Public reads approved assignments" on public.assignments
for select using (status = 'approved');

-- Students can submit their own pending records.
drop policy if exists "Students submit own assignments" on public.assignments;
create policy "Students submit own assignments" on public.assignments
for insert to authenticated with check (author_id = auth.uid() and status = 'pending');

-- Admins can review and manage all records. Set app_metadata.role=admin for trusted admin users.
drop policy if exists "Admins manage assignments" on public.assignments;
create policy "Admins manage assignments" on public.assignments
for all to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Create a PRIVATE Storage bucket named "assignments".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assignments', 'assignments', false, 15728640,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public = false, file_size_limit = 15728640;

-- Students may upload only into a folder named with their own auth UID.
drop policy if exists "Students upload own files" on storage.objects;
create policy "Students upload own files" on storage.objects
for insert to authenticated
with check (bucket_id = 'assignments' and (storage.foldername(name))[1] = auth.uid()::text);

-- Public downloads are served through short-lived signed URLs created only for approved records.
drop policy if exists "Approved files can be read" on storage.objects;
create policy "Approved files can be read" on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'assignments'
  and (
    exists (select 1 from public.assignments a where a.file_path = name and a.status = 'approved')
    or (auth.uid() is not null and (storage.foldername(name))[1] = auth.uid()::text)
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
);

drop policy if exists "Admins update files" on storage.objects;
create policy "Admins update files" on storage.objects
for update to authenticated
using (bucket_id = 'assignments' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check (bucket_id = 'assignments' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins delete files" on storage.objects;
create policy "Admins delete files" on storage.objects
for delete to authenticated
using (bucket_id = 'assignments' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- After creating your account, promote your own user to admin from Supabase SQL Editor:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'YOUR_ADMIN_EMAIL';
-- Then sign out and sign in again so the new role is included in your JWT.
