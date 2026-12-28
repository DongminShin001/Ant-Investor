-- Trust: reader reports ("this explanation looks wrong") and the weekly check by a person.
-- Both tables are private. The site only shows what the pipeline publishes from them
-- (`accuracyWeeks` and `corrections` in site_content).

-- ---------------------------------------------------------------- reports from readers

create table public.explanation_reports (
  id          bigint generated always as identity primary key,
  ticker      text not null check (ticker ~ '^[A-Z0-9.\-]{1,12}$'),
  day         date not null,               -- the explained day
  locale      text not null check (locale in ('en', 'ko')),
  reason      text not null check (reason in ('cause', 'number', 'unclear', 'language')),
  note        text not null default '' check (length(note) <= 300),
  device      uuid not null,               -- random id from the browser, not linked to a person
  created_at  timestamptz not null default now(),
  unique (device, ticker, day)
);
create index explanation_reports_time_idx on public.explanation_reports (created_at);
create index explanation_reports_day_idx on public.explanation_reports (ticker, day);

alter table public.explanation_reports enable row level security;
revoke all on public.explanation_reports from anon, authenticated;
-- Visitors can add a report and nothing else: they cannot read, change or delete any.
grant insert (ticker, day, locale, reason, note, device) on public.explanation_reports to anon, authenticated;
create policy "anyone can report" on public.explanation_reports for insert to anon, authenticated with check (true);

-- A flood of fake reports can fill one day's allowance, never the database.
create function public.limit_explanation_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.explanation_reports where created_at > now() - interval '1 day') >= 2000 then
    raise exception 'too many reports today';
  end if;
  return new;
end $$;
revoke all on function public.limit_explanation_reports() from public;
create trigger limit_explanation_reports before insert on public.explanation_reports
  for each row execute function public.limit_explanation_reports();

create view public.explanation_report_counts with (security_invoker = true) as
  select ticker, day, count(*)::int as reports from public.explanation_reports group by ticker, day;
revoke all on public.explanation_report_counts from anon, authenticated;

-- ---------------------------------------------------------------- the weekly check

-- `python -m ant_pipeline.accuracy pick` adds the rows. A person fills in `verdict` and, for a
-- wrong explanation, the corrected text. `python -m ant_pipeline.accuracy publish` does the rest.
create table public.explanation_reviews (
  id                 bigint generated always as identity primary key,
  week               date not null check (extract(isodow from week) = 1),
  ticker             text not null check (ticker ~ '^[A-Z0-9.\-]{1,12}$'),
  day                date not null,
  picked_by          text not null check (picked_by in ('random', 'report')),
  said_en            text not null,
  said_ko            text not null,
  headline           text,
  source_url         text,
  verdict            text check (verdict in ('right', 'partly', 'wrong', 'unclear')),
  fixed_en           text check (length(fixed_en) between 1 and 200),
  fixed_ko           text check (length(fixed_ko) between 1 and 200),
  -- Where the corrected reason comes from. Leave all three empty when no source explains the move.
  fixed_headline     text,
  fixed_source_name  text,
  fixed_source_url   text check (fixed_source_url ~ '^https?://'),
  reviewed_at        timestamptz,
  unique (ticker, day)
);
create index explanation_reviews_week_idx on public.explanation_reviews (week);
alter table public.explanation_reviews enable row level security;
revoke all on public.explanation_reviews from anon, authenticated;

create function public.stamp_explanation_review() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.verdict is distinct from old.verdict then
    new.reviewed_at := case when new.verdict is null then null else now() end;
  end if;
  return new;
end $$;
create trigger stamp_explanation_review before update on public.explanation_reviews
  for each row execute function public.stamp_explanation_review();

-- Supabase creates service_role; plain Postgres in CI may not have it.
do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    grant select, insert, update, delete on public.explanation_reports, public.explanation_reviews to service_role;
    grant select on public.explanation_report_counts to service_role;
  end if;
end $$;
