-- CI only: the minimum of Supabase's auth schema and roles so the migrations
-- can be applied to a plain Postgres to check they are valid SQL.
-- Never run this against a real Supabase project.
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email varchar(255));
create table if not exists auth.audit_log_entries (id uuid primary key default gen_random_uuid(), payload json);
create or replace function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
end $$;
grant usage on schema auth, public to anon, authenticated, service_role;
