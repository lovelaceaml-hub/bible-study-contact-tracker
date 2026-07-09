-- Bible Study Contact Tracker — Supabase schema
-- =============================================================================
-- Run this once in your Supabase project: SQL Editor -> New query -> paste ->
-- Run. It creates the tables, row-level security, the group RPCs, and turns on
-- realtime. Safe to re-run (idempotent).
--
-- Data model: a `group` is one ministry team. Each signed-in user has a
-- `profile` (display name + which group they're in). A `contact` belongs to a
-- group and stores the whole rich contact object in a `data` jsonb column, so
-- the app's nested shape (log, completed, scheduled, metWith) round-trips
-- exactly and a single realtime channel keeps every teammate's phone live.
-- =============================================================================

-- ---------- tables ----------------------------------------------------------
create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  invite_code text not null unique,
  created_by  uuid references auth.users (id),
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  group_id     uuid references public.groups (id) on delete set null,
  created_at   timestamptz not null default now()
);

create table if not exists public.contacts (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

create index if not exists contacts_group_id_idx on public.contacts (group_id);
create index if not exists profiles_group_id_idx on public.profiles (group_id);

-- ---------- helpers ---------------------------------------------------------
-- SECURITY DEFINER so it can read profiles without tripping the RLS policies
-- that call it (avoids infinite recursion).
create or replace function public.current_group_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select group_id from public.profiles where id = auth.uid()
$$;

create or replace function public.gen_invite_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no ambiguous chars
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.groups where invite_code = code);
  end loop;
  return code;
end;
$$;

-- keep contacts.updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists contacts_touch on public.contacts;
create trigger contacts_touch before update on public.contacts
  for each row execute function public.touch_updated_at();

-- ---------- group RPCs (SECURITY DEFINER) -----------------------------------
create or replace function public.create_group(p_name text)
returns public.groups
language plpgsql
security definer
set search_path = public
as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  insert into public.groups (name, invite_code, created_by)
    values (coalesce(nullif(trim(p_name), ''), 'My Team'), public.gen_invite_code(), auth.uid())
    returning * into g;
  update public.profiles set group_id = g.id where id = auth.uid();
  return g;
end;
$$;

create or replace function public.join_group(p_code text)
returns public.groups
language plpgsql
security definer
set search_path = public
as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  select * into g from public.groups where invite_code = upper(trim(p_code));
  if g.id is null then raise exception 'Invalid invite code'; end if;
  update public.profiles set group_id = g.id where id = auth.uid();
  return g;
end;
$$;

-- ---------- row-level security ----------------------------------------------
alter table public.groups   enable row level security;
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;

-- profiles: see yourself and your teammates; only edit your own row.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or group_id = public.current_group_id());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert
  with check (id = auth.uid());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- groups: members can read their own group (joining happens via join_group RPC).
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select
  using (id = public.current_group_id());

-- contacts: full access within your own group only.
drop policy if exists contacts_all on public.contacts;
create policy contacts_all on public.contacts for all
  using (group_id = public.current_group_id())
  with check (group_id = public.current_group_id());

-- ---------- grants ----------------------------------------------------------
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text)   to authenticated;
grant execute on function public.current_group_id() to authenticated;

-- ---------- realtime --------------------------------------------------------
-- Broadcast contact + roster changes to every teammate's device.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'contacts'
  ) then
    alter publication supabase_realtime add table public.contacts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;
