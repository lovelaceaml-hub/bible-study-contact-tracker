-- 2026-11-03 review: close two ways a signed-in member could reach data they
-- should not see. Safe to re-run. NOT applied automatically — paste into the
-- Supabase SQL Editor yourself when you are ready (see docs/reviews/2026-11-03-review.md).
--
-- 1. profiles.group_id could be written directly (insert or update of your own
--    row), so anyone who learned a group's id — e.g. a preaching partner, who
--    can read the owner's profile — could put themselves in that group and
--    read every groupmate's contacts without the invite code.
--    Fix: members may only write id + display_name. Group changes go through
--    the create_group / join_group / leave_group functions, which run as the
--    table owner and are not affected by these column grants.
--
-- 2. contacts.owner_id could be changed by anyone allowed to edit a contact
--    (groupmates, partners), letting them take over or hand away a contact.
--    Fix: members may only write data + updated_by on existing rows, and
--    updated_by is forced to the real signed-in member.

revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, display_name) on public.profiles to authenticated;
grant update (id, display_name) on public.profiles to authenticated;

revoke update on public.contacts from anon, authenticated;
grant update (data, updated_by) on public.contacts to authenticated;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists contacts_touch on public.contacts;
create trigger contacts_touch before insert or update on public.contacts
  for each row execute function public.touch_updated_at();
