-- What the site shows in real mode, one row per piece of content.
--
-- `key` is a piece from apps/web/src/content/map.json. `item` is the ticker for per-stock
-- pieces and '' for the rest. `locale` is 'all' for numbers and a language for words.
-- A failed job simply does not write, so the last good version stays.

create table public.site_content (
  key         text not null,
  item        text not null default '',
  locale      text not null default 'all' check (locale in ('all', 'en', 'ko')),
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  primary key (key, item, locale)
);

alter table public.site_content enable row level security;
create policy "public read" on public.site_content for select to anon, authenticated using (true);
grant select on public.site_content to anon, authenticated;

-- Every AI text we published or held back, with the facts it was checked against and what
-- was wrong. Used for the weekly spot-check. Private: no policy, so only the pipeline sees it.
create table public.content_checks (
  id          bigint generated always as identity primary key,
  key         text not null,
  item        text not null default '',
  attempt     smallint not null,
  published   boolean not null,
  texts       jsonb not null,
  facts       jsonb not null,
  problems    jsonb not null default '[]'::jsonb,
  writer      text not null,
  checker     text,              -- null when our own rules rejected it before the second AI
  created_at  timestamptz not null default now()
);
create index content_checks_time_idx on public.content_checks (created_at desc);
alter table public.content_checks enable row level security;
revoke all on public.content_checks from anon, authenticated;

-- Supabase creates service_role; plain Postgres in CI may not have it.
do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    grant select, insert, update, delete on public.site_content, public.content_checks to service_role;
  end if;
end $$;
