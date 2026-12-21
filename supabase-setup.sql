-- =====================================================================
--  Metallix website: admin panel database
--  Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
--  It is safe to run again. Every name starts with mx_ so it can share
--  a Supabase project that already holds other apps.
-- =====================================================================

-- 1. Who may edit the website (add your login email at the bottom)
create table if not exists public.mx_admins (
  email text primary key
);

-- 2. Text changed in the admin panel (one row per changed piece of text)
create table if not exists public.mx_content (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- 3. Photos, videos and 3D models of past work, per service
create table if not exists public.mx_media (
  id          uuid primary key default gen_random_uuid(),
  service     text not null,
  kind        text not null check (kind in ('image', 'video', 'model')),
  url         text not null,
  path        text,
  poster      text,
  poster_path text,
  title       text not null default '',
  caption     text not null default '',
  featured    boolean not null default false,
  sort        integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists mx_media_service_idx on public.mx_media (service, sort);

-- 4. Is the signed-in person an admin?
create or replace function public.mx_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.mx_admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.mx_is_admin() to anon, authenticated;

-- 5. Row level security: anyone can read the website content,
--    only admins can change it
alter table public.mx_admins  enable row level security;
alter table public.mx_content enable row level security;
alter table public.mx_media   enable row level security;

drop policy if exists "mx_admins: admins read"   on public.mx_admins;
drop policy if exists "mx_content: public read"  on public.mx_content;
drop policy if exists "mx_content: admins write" on public.mx_content;
drop policy if exists "mx_media: public read"    on public.mx_media;
drop policy if exists "mx_media: admins write"   on public.mx_media;

create policy "mx_admins: admins read" on public.mx_admins
  for select to authenticated using (public.mx_is_admin());

create policy "mx_content: public read" on public.mx_content
  for select using (true);
create policy "mx_content: admins write" on public.mx_content
  for all to authenticated
  using (public.mx_is_admin()) with check (public.mx_is_admin());

create policy "mx_media: public read" on public.mx_media
  for select using (true);
create policy "mx_media: admins write" on public.mx_media
  for all to authenticated
  using (public.mx_is_admin()) with check (public.mx_is_admin());

-- 6. File storage for uploads (public to view, admins to upload)
insert into storage.buckets (id, name, public, file_size_limit)
values ('mx-media', 'mx-media', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "mx-media: public read"    on storage.objects;
drop policy if exists "mx-media: admins upload"  on storage.objects;
drop policy if exists "mx-media: admins update"  on storage.objects;
drop policy if exists "mx-media: admins delete"  on storage.objects;

create policy "mx-media: public read" on storage.objects
  for select using (bucket_id = 'mx-media');
create policy "mx-media: admins upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'mx-media' and public.mx_is_admin());
create policy "mx-media: admins update" on storage.objects
  for update to authenticated
  using (bucket_id = 'mx-media' and public.mx_is_admin());
create policy "mx-media: admins delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'mx-media' and public.mx_is_admin());

-- 7. YOUR admin email. Change it to the email you will sign in with,
--    then create the same user in Authentication -> Users -> Add user.
insert into public.mx_admins (email) values ('info@metallixindustries.in')
on conflict (email) do nothing;
