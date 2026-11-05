-- Local-only RLS check. Never run against the live Supabase project.
-- Run: psql < supabase/tests/local-auth-stub.sql, then psql -d rlstest < supabase/schema.sql,
-- then psql -t -A -d rlstest < supabase/tests/rls-check.sql. Uses made-up users only.
-- Expect: "self-join attempt|1", owner stays ...0a, "permission denied" for the two blocked writes.
drop database if exists rlstest; create database rlstest;
\c rlstest
do $$ begin create role anon nologin; exception when others then null; end $$;
do $$ begin create role authenticated nologin; exception when others then null; end $$;
create schema auth;
create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create publication supabase_realtime;
alter default privileges in schema public grant all on tables to anon, authenticated;
