begin;

create table if not exists public.profiles (
  id text primary key default 'main',
  full_name text not null default '',
  student_id text not null default '',
  class_name text not null default '',
  course_name text not null default '',
  intro_text text not null default '',
  avatar_url text,
  background_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  week_number smallint primary key check (week_number between 1 and 7),
  title text not null default '',
  description text not null default '',
  pdf_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  week_number smallint check (week_number between 1 and 7),
  storage_path text not null unique check (storage_path ~ '^[0-9a-f-]{36}[.]pdf$'),
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.assignments alter column pdf_url drop not null;

insert into public.profiles (id) values ('main') on conflict (id) do nothing;
insert into public.assignments (week_number, title, description)
select week, case when week = 7 then 'Báo cáo thu hoạch' else 'Bài tập tuần ' || week end, ''
from generate_series(1, 7) as week on conflict (week_number) do nothing;

create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
create table if not exists portfolio_private.admins (
  email text primary key check (email = lower(btrim(email)))
);
alter table portfolio_private.admins enable row level security;
revoke all on table portfolio_private.admins from public, anon, authenticated;

create or replace function public.can_manage_portfolio()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from auth.users as account
    join portfolio_private.admins as admin on admin.email = lower(account.email)
    where account.id = (select auth.uid())
      and account.email_confirmed_at is not null
  );
$$;
revoke all on function public.can_manage_portfolio() from public, anon, authenticated;
grant execute on function public.can_manage_portfolio() to authenticated;

create or replace function portfolio_private.pdf_exists(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from storage.objects
    where bucket_id = 'portfolio-documents' and name = object_name
  );
$$;
revoke all on function portfolio_private.pdf_exists(text) from public, anon, authenticated;
grant execute on function portfolio_private.pdf_exists(text) to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists set_assignments_updated_at on public.assignments;
create trigger set_assignments_updated_at before update on public.assignments
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.assignments enable row level security;
alter table public.portfolio_documents enable row level security;

revoke all on public.profiles, public.assignments, public.portfolio_documents from public, anon, authenticated;
grant select on public.profiles, public.assignments, public.portfolio_documents to anon, authenticated;
grant update (full_name, student_id, class_name, course_name, intro_text, avatar_url, background_url) on public.profiles to authenticated;
grant insert (week_number, title, description), update (week_number, title, description) on public.assignments to authenticated;
grant insert (title, description, week_number, storage_path, published), update (published) on public.portfolio_documents to authenticated;

drop policy if exists "public write profiles" on public.profiles;
drop policy if exists "public write assignments" on public.assignments;
drop policy if exists "public read profiles" on public.profiles;
drop policy if exists "public read assignments" on public.assignments;
create policy "public read profiles" on public.profiles for select to anon, authenticated using (id = 'main');
create policy "public read assignments" on public.assignments for select to anon, authenticated using (true);

drop policy if exists "portfolio admin update profile" on public.profiles;
create policy "portfolio admin update profile" on public.profiles for update to authenticated
using (id = 'main' and (select public.can_manage_portfolio()))
with check (id = 'main' and (select public.can_manage_portfolio()));

drop policy if exists "portfolio admin insert assignments" on public.assignments;
create policy "portfolio admin insert assignments" on public.assignments for insert to authenticated
with check ((select public.can_manage_portfolio()));
drop policy if exists "portfolio admin update assignments" on public.assignments;
create policy "portfolio admin update assignments" on public.assignments for update to authenticated
using ((select public.can_manage_portfolio())) with check ((select public.can_manage_portfolio()));

drop policy if exists "portfolio read published documents" on public.portfolio_documents;
create policy "portfolio read published documents" on public.portfolio_documents for select to anon, authenticated
using (published);
drop policy if exists "portfolio admin read documents" on public.portfolio_documents;
create policy "portfolio admin read documents" on public.portfolio_documents for select to authenticated
using ((select public.can_manage_portfolio()));
drop policy if exists "portfolio admin insert documents" on public.portfolio_documents;
create policy "portfolio admin insert documents" on public.portfolio_documents for insert to authenticated
with check ((select public.can_manage_portfolio()) and portfolio_private.pdf_exists(storage_path));
drop policy if exists "portfolio admin update documents" on public.portfolio_documents;
create policy "portfolio admin update documents" on public.portfolio_documents for update to authenticated
using ((select public.can_manage_portfolio()))
with check ((select public.can_manage_portfolio()));

insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-documents', 'portfolio-documents', false, 20971520, array['application/pdf'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public write portfolio assets" on storage.objects;
drop policy if exists "public read portfolio assets" on storage.objects;
create policy "public read portfolio assets" on storage.objects for select to anon, authenticated
using (bucket_id = 'portfolio-assets');

drop policy if exists "portfolio admin upload images" on storage.objects;
create policy "portfolio admin upload images" on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-assets'
  and name ~ '^(profile|backgrounds)/[0-9a-f-]{36}[.](jpg|png|webp|avif)$'
  and (select public.can_manage_portfolio()));
drop policy if exists "portfolio admin clean up images" on storage.objects;
create policy "portfolio admin clean up images" on storage.objects for delete to authenticated
using (bucket_id = 'portfolio-assets'
  and name ~ '^(profile|backgrounds)/[0-9a-f-]{36}[.](jpg|png|webp|avif)$'
  and (select public.can_manage_portfolio())
  and not exists (
    select 1 from public.profiles
    where avatar_url like '%/portfolio-assets/' || storage.objects.name
       or background_url like '%/portfolio-assets/' || storage.objects.name
  ));

drop policy if exists "portfolio read published PDFs" on storage.objects;
create policy "portfolio read published PDFs" on storage.objects for select to anon, authenticated
using (bucket_id = 'portfolio-documents' and exists (
  select 1 from public.portfolio_documents as document
  where document.storage_path = storage.objects.name and document.published
));
drop policy if exists "portfolio admin read PDFs" on storage.objects;
create policy "portfolio admin read PDFs" on storage.objects for select to authenticated
using (bucket_id = 'portfolio-documents' and (select public.can_manage_portfolio()));
drop policy if exists "portfolio admin upload PDFs" on storage.objects;
create policy "portfolio admin upload PDFs" on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-documents'
  and name ~ '^[0-9a-f-]{36}[.]pdf$' and (select public.can_manage_portfolio()));
drop policy if exists "portfolio admin clean up unlinked PDFs" on storage.objects;
create policy "portfolio admin clean up unlinked PDFs" on storage.objects for delete to authenticated
using (bucket_id = 'portfolio-documents' and (select public.can_manage_portfolio())
  and not exists (select 1 from public.portfolio_documents as document where document.storage_path = storage.objects.name));

commit;
