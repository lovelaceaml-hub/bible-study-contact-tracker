-- Bible Study Contact Tracker — Supabase schema (v2: personal-first sharing)
-- =============================================================================
-- Run this once in your Supabase project: SQL Editor -> New query -> paste ->
-- Run. It creates the tables, row-level security, the group + sharing RPCs,
-- and turns on realtime. Safe to re-run (idempotent).
--
-- Data model: every `contact` belongs to ONE member (`owner_id`) and stores the
-- whole rich contact object in a `data` jsonb column. Who can see a contact:
--   1. its owner,
--   2. everyone in the owner's `group` (optional — members may have none),
--   3. anyone explicitly added as a preaching partner in `contact_shares`
--      (works across groups).
-- Anyone who can see a contact can log activity on it.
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
  group_id     uuid references public.groups (id) on delete set null, -- nullable: groups are optional
  created_at   timestamptz not null default now()
);

create table if not exists public.contacts (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

-- Preaching partners: extra members who can see + log on one specific contact.
create table if not exists public.contact_shares (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  added_by   uuid references auth.users (id),
  created_at timestamptz not null default now(),
  primary key (contact_id, user_id)
);

create index if not exists contacts_owner_id_idx on public.contacts (owner_id);
create index if not exists profiles_group_id_idx on public.profiles (group_id);
create index if not exists contact_shares_user_id_idx on public.contact_shares (user_id);

-- ---------- helpers ---------------------------------------------------------
-- SECURITY DEFINER so these can read tables without tripping the RLS policies
-- that call them (avoids infinite recursion between policies).
create or replace function public.current_group_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select group_id from public.profiles where id = auth.uid()
$$;

create or replace function public.user_group_id(p_user uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select group_id from public.profiles where id = p_user
$$;

-- The single visibility rule: owner, owner's groupmates, or preaching partner.
create or replace function public.can_see_contact(p_contact uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.contacts c
    where c.id = p_contact
      and (
        c.owner_id = auth.uid()
        or exists (
          select 1 from public.contact_shares s
          where s.contact_id = c.id and s.user_id = auth.uid()
        )
        or (
          public.user_group_id(c.owner_id) is not null
          and public.user_group_id(c.owner_id) = public.current_group_id()
        )
      )
  )
$$;

-- Two members are "connected" when one's contact is shared with the other —
-- used so partners can see each other's display names.
create or replace function public.shares_contact_with(p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.contacts c
    where
      (c.owner_id = auth.uid()
        or exists (select 1 from public.contact_shares s1
                   where s1.contact_id = c.id and s1.user_id = auth.uid()))
      and
      (c.owner_id = p_other
        or exists (select 1 from public.contact_shares s2
                   where s2.contact_id = c.id and s2.user_id = p_other))
  )
$$;

create or replace function public.gen_invite_code()
returns text
language plpgsql
set search_path = public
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
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.updated_by := auth.uid(); -- can't be spoofed by the client
  end if;
  return new;
end;
$$;

drop trigger if exists contacts_touch on public.contacts;
create trigger contacts_touch before insert or update on public.contacts
  for each row execute function public.touch_updated_at();

-- ---------- RPCs (SECURITY DEFINER) -----------------------------------------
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
    values (coalesce(nullif(trim(p_name), ''), 'My Group'), public.gen_invite_code(), auth.uid())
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

create or replace function public.leave_group()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  update public.profiles set group_id = null where id = auth.uid();
end;
$$;

-- Look up a registered member by their exact email, so a preaching partner can
-- be added without exposing the whole member list.
create or replace function public.find_member(p_email text)
returns table (user_id uuid, display_name text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, coalesce(p.display_name, 'Member')
  from auth.users u
  join public.profiles p on p.id = u.id
  where auth.uid() is not null
    and lower(u.email) = lower(trim(p_email))
$$;

-- ---------- row-level security ----------------------------------------------
alter table public.groups         enable row level security;
alter table public.profiles       enable row level security;
alter table public.contacts       enable row level security;
alter table public.contact_shares enable row level security;

-- profiles: yourself, your groupmates, and members connected to you through a
-- shared contact; only edit your own row.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (
    id = auth.uid()
    or (group_id is not null and group_id = public.current_group_id())
    or public.shares_contact_with(id)
  );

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

-- contacts: visible per can_see_contact; anyone who can see it can log on it;
-- only the owner can create rows as themselves or delete.
drop policy if exists contacts_all    on public.contacts;
drop policy if exists contacts_select on public.contacts;
drop policy if exists contacts_insert on public.contacts;
drop policy if exists contacts_update on public.contacts;
drop policy if exists contacts_delete on public.contacts;
-- owner_id = auth.uid() lets an owner read back the row they are inserting
-- (can_see_contact looks the row up in the table, where it is not yet).
create policy contacts_select on public.contacts for select
  using (owner_id = auth.uid() or public.can_see_contact(id));
create policy contacts_insert on public.contacts for insert
  with check (owner_id = auth.uid());
create policy contacts_update on public.contacts for update
  using (public.can_see_contact(id))
  with check (public.can_see_contact(id));
create policy contacts_delete on public.contacts for delete
  using (owner_id = auth.uid());

-- contact_shares: anyone who can see the contact can see / add / remove its
-- partners (a partner can also remove themselves).
drop policy if exists contact_shares_select on public.contact_shares;
drop policy if exists contact_shares_insert on public.contact_shares;
drop policy if exists contact_shares_delete on public.contact_shares;
create policy contact_shares_select on public.contact_shares for select
  using (public.can_see_contact(contact_id));
create policy contact_shares_insert on public.contact_shares for insert
  with check (public.can_see_contact(contact_id) and added_by = auth.uid());
create policy contact_shares_delete on public.contact_shares for delete
  using (public.can_see_contact(contact_id));

-- ---------- grants -----------------------------------------------------------
-- Signed-in members only; nothing callable anonymously.
revoke execute on function public.create_group(text)        from public, anon;
revoke execute on function public.join_group(text)          from public, anon;
revoke execute on function public.leave_group()             from public, anon;
revoke execute on function public.find_member(text)         from public, anon;
revoke execute on function public.current_group_id()        from public, anon;
revoke execute on function public.user_group_id(uuid)       from public, anon;
revoke execute on function public.can_see_contact(uuid)     from public, anon;
revoke execute on function public.shares_contact_with(uuid) from public, anon;
revoke execute on function public.gen_invite_code()         from public, anon;

grant execute on function public.create_group(text)        to authenticated;
grant execute on function public.join_group(text)          to authenticated;
grant execute on function public.leave_group()             to authenticated;
grant execute on function public.find_member(text)         to authenticated;
grant execute on function public.current_group_id()        to authenticated;
grant execute on function public.user_group_id(uuid)       to authenticated;
grant execute on function public.can_see_contact(uuid)     to authenticated;
grant execute on function public.shares_contact_with(uuid) to authenticated;

-- Column-level write limits (2026-11-03 review). Members may not write
-- profiles.group_id directly (that would skip the invite code) or change
-- contacts.owner_id (that would take over a contact). Group changes go through
-- the SECURITY DEFINER RPCs above, which these grants don't affect.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, display_name) on public.profiles to authenticated;
grant update (id, display_name) on public.profiles to authenticated;
revoke update on public.contacts from anon, authenticated;
grant update (data, updated_by) on public.contacts to authenticated;

-- ---------- realtime ---------------------------------------------------------
-- Broadcast contact, roster, and partner changes; RLS scopes what each
-- signed-in device actually receives.
do $$
declare t text;
begin
  foreach t in array array['contacts', 'profiles', 'contact_shares'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
