-- 2026-12-15: adding a contact never worked. Safe to re-run.
--
-- The app adds a contact with an insert that hands back the new row's id
-- (insert ... returning id). Postgres only hands a row back if the member may
-- read it, so the read rule on contacts is checked against the new row. That
-- rule called can_see_contact(id), which looks the contact up in the table,
-- and the row being inserted is not in the table yet. So the check said no and
-- Postgres refused the whole insert with "new row violates row-level security
-- policy for table contacts".
--
-- Fix: let the read rule also accept "I own this row" directly from the row
-- itself. This shows nobody anything new: owners could already see their own
-- contacts through can_see_contact, and the insert rule already requires
-- owner_id = the signed-in member.
--
-- Does not touch the 2026-11-03 column limits: members still may only update
-- contacts(data, updated_by) and write profiles(id, display_name).

drop policy if exists contacts_select on public.contacts;
create policy contacts_select on public.contacts for select
  using (owner_id = auth.uid() or public.can_see_contact(id));
