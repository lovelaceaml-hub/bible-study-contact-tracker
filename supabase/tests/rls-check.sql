-- Local-only RLS check. Never run against the live Supabase project.
-- Run: psql < supabase/tests/local-auth-stub.sql, then psql -d rlstest < supabase/schema.sql,
-- then psql -t -A -d rlstest < supabase/tests/rls-check.sql. Uses made-up users only.
-- Expect: "self-join attempt|1", owner stays ...0a, "permission denied" for the two blocked writes.
\set ON_ERROR_STOP off
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','a@x.test'),('00000000-0000-0000-0000-00000000000b','b@x.test'),('00000000-0000-0000-0000-00000000000c','c@x.test');
insert into profiles(id,display_name) values ('00000000-0000-0000-0000-00000000000a','A'),('00000000-0000-0000-0000-00000000000b','B'),('00000000-0000-0000-0000-00000000000c','C');
set role authenticated;
select set_config('request.uid','00000000-0000-0000-0000-00000000000a',false);
select id as gid from create_group('G') \gset
insert into contacts(id,owner_id,data) values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-00000000000a','{"n":"x"}');
insert into contacts(id,owner_id,data) values ('22222222-2222-2222-2222-222222222222','00000000-0000-0000-0000-00000000000a','{"n":"y"}');
insert into contact_shares values ('11111111-1111-1111-1111-111111111111','00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000a');
-- B is a partner on one contact: can read A's profile incl group_id
select set_config('request.uid','00000000-0000-0000-0000-00000000000b',false);
select 'B sees A group_id', group_id is not null from profiles where id='00000000-0000-0000-0000-00000000000a';
select 'B contacts before', count(*) from contacts;
update profiles set group_id = :'gid' where id='00000000-0000-0000-0000-00000000000b';
select 'B contacts after self-join attempt', count(*) from contacts;
insert into profiles(id,display_name) values ('00000000-0000-0000-0000-00000000000b','B2') on conflict (id) do update set id=excluded.id, display_name=excluded.display_name;
select 'B display name', display_name from profiles where id='00000000-0000-0000-0000-00000000000b';
update contacts set owner_id='00000000-0000-0000-0000-00000000000b' where id='11111111-1111-1111-1111-111111111111';
update contacts set data='{"n":"x2"}', updated_by='00000000-0000-0000-0000-00000000000c' where id='11111111-1111-1111-1111-111111111111';
select 'owner/updated_by', owner_id, updated_by, data from contacts where id='11111111-1111-1111-1111-111111111111';
-- C (stranger) joins legitimately via invite code
select set_config('request.uid','00000000-0000-0000-0000-00000000000c',false);
select 'C before join', count(*) from contacts;
reset role; select invite_code as code from groups \gset
set role authenticated;
select join_group(:'code') is not null;
select 'C after join', count(*) from contacts;
select leave_group();
select 'C after leave', count(*) from contacts;
set role anon; select set_config('request.uid','',false);
select 'anon contacts', count(*) from contacts;
select 'anon profiles', count(*) from profiles;
