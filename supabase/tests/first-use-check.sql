-- Local-only check of the app's first-use path and the contacts/profiles rules.
-- Never run against the live Supabase project. Made-up members only.
-- Run with supabase/tests/run-local.sh (it builds a throwaway database first).
-- Each check prints "ok - ..."; the first failure stops the script with "FAIL: ...".
--
-- The statements mirror what the app sends through the Supabase client
-- (src/lib/store/supabase.ts):
--   onboarding  profiles.upsert({id, display_name})   -> insert .. on conflict (id) do update
--   add contact contacts.insert({...}).select('id')   -> insert .. returning id
--   log / edit  contacts.update({data, updated_by})   -> update .. set data, updated_by
--   list        contacts.select('id, owner_id, data')
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;

-- ---------- helpers (created as the database owner) ---------------------------
create schema t;
grant usage on schema t to authenticated, anon;

create function t.ok(label text, cond boolean) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok - %', label;
end $$;

-- Runs a statement as the current role and expects it to be refused.
create function t.refused(label text, stmt text, expected text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if position(expected in sqlerrm) = 0 then
      raise exception 'FAIL: % (refused, but with: %)', label, sqlerrm;
    end if;
    raise notice 'ok - % (refused: %)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % (statement was allowed)', label;
end $$;

-- Runs a statement as the current role and returns how many rows it touched.
create function t.rows(stmt text) returns int language plpgsql as $$
declare n int;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n;
end $$;

-- Runs a query as the current role and expects no rows back (being refused
-- outright also counts: signed-out requests may not call the rule functions).
create function t.nothing(label text, query text) returns void language plpgsql as $$
declare n int;
begin
  execute format('select count(*) from (%s) q', query) into n;
  perform t.ok(label || ' (0 rows)', n = 0);
exception when insufficient_privilege then
  raise notice 'ok - % (refused: %)', label, sqlerrm;
end $$;

grant execute on all functions in schema t to authenticated, anon;

-- Made-up members: Lena leads a group, Max joins it, Sam is in no group,
-- Pia is a preaching partner on one of Max's contacts.
insert into auth.users values
  ('00000000-0000-0000-0000-0000000000a1', 'lena@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'max@example.test'),
  ('00000000-0000-0000-0000-0000000000c3', 'sam@example.test'),
  ('00000000-0000-0000-0000-0000000000d4', 'pia@example.test');
\set lena '00000000-0000-0000-0000-0000000000a1'
\set max  '00000000-0000-0000-0000-0000000000b2'
\set sam  '00000000-0000-0000-0000-0000000000c3'
\set pia  '00000000-0000-0000-0000-0000000000d4'

set role authenticated;

-- ---------- 1. first sign-in creates a profile -------------------------------
select set_config('request.uid', :'lena', false) \g /dev/null
select t.ok('first sign-in: no profile yet, so the app shows onboarding',
  not exists (select 1 from profiles where id = auth.uid()));
insert into profiles (id, display_name) values (:'lena', 'Lena')
  on conflict (id) do update set id = excluded.id, display_name = excluded.display_name;
select t.ok('first sign-in: onboarding saves the name',
  (select display_name from profiles where id = auth.uid()) = 'Lena');
select t.ok('first sign-in: new profile has no group',
  (select group_id from profiles where id = auth.uid()) is null);
insert into profiles (id, display_name) values (:'lena', 'Lena R')
  on conflict (id) do update set id = excluded.id, display_name = excluded.display_name;
select t.ok('onboarding again (name change) updates the same profile',
  (select display_name from profiles where id = auth.uid()) = 'Lena R');
select t.refused('a member cannot create a profile for someone else',
  format('insert into profiles (id, display_name) values (%L, %L)', :'max', 'Fake'),
  'row-level security');

select set_config('request.uid', :'max', false) \g /dev/null
insert into profiles (id, display_name) values (:'max', 'Max')
  on conflict (id) do update set id = excluded.id, display_name = excluded.display_name;
select set_config('request.uid', :'sam', false) \g /dev/null
insert into profiles (id, display_name) values (:'sam', 'Sam')
  on conflict (id) do update set id = excluded.id, display_name = excluded.display_name;
select set_config('request.uid', :'pia', false) \g /dev/null
insert into profiles (id, display_name) values (:'pia', 'Pia')
  on conflict (id) do update set id = excluded.id, display_name = excluded.display_name;

-- ---------- 2. add a contact (the bug) ----------------------------------------
select set_config('request.uid', :'max', false) \g /dev/null
select t.ok('empty list before the first contact', (select count(*) from contacts) = 0);
insert into contacts (owner_id, data, updated_by)
  values (:'max', '{"name":"Test Person One","log":[]}', :'max')
  returning id as max_c1 \gset
select t.ok('add contact returns the new id', :'max_c1' is not null);
insert into contacts (owner_id, data, updated_by)
  values (:'max', '{"name":"Test Person Two","log":[]}', :'max')
  returning id as max_c2 \gset
select t.ok('list shows both new contacts',
  (select count(*) from contacts) = 2);
select t.ok('owner and updated_by are the signed-in member',
  (select bool_and(owner_id = auth.uid() and updated_by = auth.uid()) from contacts));
select t.refused('cannot add a contact owned by someone else',
  format('insert into contacts (owner_id, data) values (%L, %L) returning id', :'lena', '{"name":"x"}'),
  'row-level security');

-- ---------- 3. edit (log activity) --------------------------------------------
select t.ok('edit: owner can save data + updated_by',
  t.rows(format('update contacts set data = %L, updated_by = %L where id = %L',
    '{"name":"Test Person One","log":[{"t":"note"}]}', :'max', :'max_c1')) = 1);
select t.ok('edit: saved data reads back',
  (select data->'log'->0->>'t' from contacts where id = :'max_c1') = 'note');
select t.ok('edit: updated_by cannot be spoofed (trigger sets it)',
  t.rows(format('update contacts set data = data, updated_by = %L where id = %L', :'sam', :'max_c1')) = 1
  and (select updated_by from contacts where id = :'max_c1') = auth.uid());

-- ---------- 4. another member sees nothing ------------------------------------
select set_config('request.uid', :'sam', false) \g /dev/null
select t.ok('stranger sees no contacts', (select count(*) from contacts) = 0);
select t.ok('stranger sees only their own profile',
  (select array_agg(id) from profiles) = array[auth.uid()]);
select t.ok('stranger cannot edit a contact (0 rows)',
  t.rows(format('update contacts set data = %L where id = %L', '{"name":"hacked"}', :'max_c1')) = 0);
select t.ok('stranger cannot delete a contact (0 rows)',
  t.rows(format('delete from contacts where id = %L', :'max_c1')) = 0);
select t.refused('stranger cannot add themselves as a partner',
  format('insert into contact_shares (contact_id, user_id, added_by) values (%L, %L, %L)', :'max_c1', :'sam', :'sam'),
  'row-level security');

-- ---------- 5. leader view (group) --------------------------------------------
select set_config('request.uid', :'lena', false) \g /dev/null
select invite_code as code from create_group('Test Group') \gset
select t.ok('leader sees nothing before anyone joins', (select count(*) from contacts) = 0);
select set_config('request.uid', :'max', false) \g /dev/null
select join_group(:'code') \g /dev/null
select set_config('request.uid', :'lena', false) \g /dev/null
select t.ok('leader sees the member''s contacts after they join',
  (select count(*) from contacts where owner_id = :'max') = 2);
select t.ok('leader sees the member on the roster',
  exists (select 1 from profiles where id = :'max'));
select t.ok('leader can log on a member''s contact',
  t.rows(format('update contacts set data = %L, updated_by = %L where id = %L',
    '{"name":"Test Person One","log":[{"t":"note"},{"t":"call"}]}', :'lena', :'max_c1')) = 1);
insert into contacts (owner_id, data, updated_by)
  values (:'lena', '{"name":"Test Person Three","log":[]}', :'lena')
  returning id as lena_c1 \gset
select set_config('request.uid', :'max', false) \g /dev/null
select t.ok('member sees the leader''s new contact too',
  exists (select 1 from contacts where id = :'lena_c1'));
select set_config('request.uid', :'sam', false) \g /dev/null
select t.ok('stranger still sees nothing', (select count(*) from contacts) = 0);

-- ---------- 6. preaching partner ----------------------------------------------
select set_config('request.uid', :'max', false) \g /dev/null
insert into contact_shares (contact_id, user_id, added_by) values (:'max_c2', :'pia', :'max')
  on conflict (contact_id, user_id) do update set added_by = excluded.added_by;
select set_config('request.uid', :'pia', false) \g /dev/null
select t.ok('partner sees only the shared contact',
  (select array_agg(id) from contacts) = array[:'max_c2'::uuid]);

-- ---------- 7. owner change blocked -------------------------------------------
select set_config('request.uid', :'lena', false) \g /dev/null
select t.refused('groupmate cannot take over a contact (owner_id)',
  format('update contacts set owner_id = %L where id = %L', :'lena', :'max_c1'),
  'permission denied');
select set_config('request.uid', :'pia', false) \g /dev/null
select t.refused('partner cannot take over a contact (owner_id)',
  format('update contacts set owner_id = %L where id = %L', :'pia', :'max_c2'),
  'permission denied');
select set_config('request.uid', :'max', false) \g /dev/null
select t.refused('owner cannot hand a contact away (owner_id)',
  format('update contacts set owner_id = %L where id = %L', :'sam', :'max_c1'),
  'permission denied');
select t.refused('owner cannot rewrite a contact id',
  format('update contacts set id = gen_random_uuid() where id = %L', :'max_c1'),
  'permission denied');

-- ---------- 8. group change blocked -------------------------------------------
select set_config('request.uid', :'sam', false) \g /dev/null
select t.refused('stranger cannot put themselves in a group (update)',
  format('update profiles set group_id = (select group_id from profiles where id = %L) where id = %L', :'max', :'sam'),
  'permission denied');
select t.refused('stranger cannot put themselves in a group (upsert)',
  format('insert into profiles (id, display_name, group_id) values (%L, %L, gen_random_uuid()) on conflict (id) do update set group_id = excluded.group_id', :'sam', 'Sam'),
  'permission denied');
select set_config('request.uid', :'pia', false) \g /dev/null
select t.refused('partner cannot join the owner''s group by writing group_id',
  format('update profiles set group_id = %L where id = %L', '00000000-0000-0000-0000-000000000000', :'pia'),
  'permission denied');
select t.ok('partner is still in no group',
  (select group_id from profiles where id = auth.uid()) is null);

-- ---------- 9. the new read rule shows nobody anything new --------------------
reset role;
do $$
declare u uuid; visible int; allowed int;
begin
  for u in select id from auth.users loop
    perform set_config('request.uid', u::text, false);
    select count(*) into visible from contacts c where c.owner_id = auth.uid() or public.can_see_contact(c.id);
    select count(*) into allowed from contacts c where public.can_see_contact(c.id);
    perform t.ok(format('read rule matches can_see_contact for %s (%s rows)', u, visible), visible = allowed);
  end loop;
end $$;

-- ---------- 10. the 2026-11-03 column limits are unchanged --------------------
select t.ok('authenticated may update only contacts(data, updated_by)',
  (select array_agg(column_name::text order by column_name) from information_schema.column_privileges
    where grantee = 'authenticated' and table_name = 'contacts' and privilege_type = 'UPDATE')
  = array['data', 'updated_by']);
select t.ok('authenticated may update only profiles(display_name, id)',
  (select array_agg(column_name::text order by column_name) from information_schema.column_privileges
    where grantee = 'authenticated' and table_name = 'profiles' and privilege_type = 'UPDATE')
  = array['display_name', 'id']);
select t.ok('authenticated may insert only profiles(display_name, id)',
  (select array_agg(column_name::text order by column_name) from information_schema.column_privileges
    where grantee = 'authenticated' and table_name = 'profiles' and privilege_type = 'INSERT')
  = array['display_name', 'id']);
select t.ok('no table-wide update on contacts or profiles for members',
  not has_table_privilege('authenticated', 'public.contacts', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
  and not has_table_privilege('anon', 'public.contacts', 'UPDATE')
  and not has_table_privilege('anon', 'public.profiles', 'UPDATE'));

-- ---------- 11. signed out sees nothing ---------------------------------------
set role anon;
select set_config('request.uid', '', false) \g /dev/null
select t.nothing('signed out: no contacts', 'select * from contacts');
select t.nothing('signed out: no profiles', 'select * from profiles');
reset role;

\echo ALL CHECKS PASSED
