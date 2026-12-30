-- Do visitors come back, and do pages break in their browser?
-- Only totals are stored: no row is about one person, and there is no id of any kind.
-- Look at the results in Supabase, Table Editor: visitors_by_week, visitors_by_day, crashes_30_days.
-- Safe to run twice, so pasting it by hand before GitHub runs it does no harm.

-- ---------------------------------------------------------------- visitors

-- One row per day and per week in which those people first came. Days are New York days.
create table if not exists public.visitor_counts (
  day            date not null,
  first_week     date not null check (extract(isodow from first_week) = 1),  -- a Monday
  visitors       int not null default 0,  -- browsers that came that day
  new_visitors   int not null default 0,  -- of those, here for the first time
  second_day     int not null default 0,  -- of those, back for the first time
  week_visitors  int not null default 0,  -- of those, on their first day of this week
  primary key (day, first_week)
);
alter table public.visitor_counts enable row level security;
revoke all on public.visitor_counts from anon, authenticated;

-- The website calls this once a day per browser. Visitors can add to a total and nothing else.
create or replace function public.count_visit(first_week date, step text, new_week boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/New_York')::date;
  monday date := date_trunc('week', today)::date;
begin
  if step is null or step not in ('new', 'second', 'later') or new_week is null or first_week is null
    or extract(isodow from first_week) <> 1 or first_week < '2026-12-28' or first_week > monday then
    raise exception 'not a visit';
  end if;
  insert into public.visitor_counts as c (day, first_week, visitors, new_visitors, second_day, week_visitors)
  values (today, count_visit.first_week, 1, (step = 'new')::int, (step = 'second')::int, new_week::int)
  on conflict on constraint visitor_counts_pkey do update set
    visitors = c.visitors + 1,
    new_visitors = c.new_visitors + excluded.new_visitors,
    second_day = c.second_day + excluded.second_day,
    week_visitors = c.week_visitors + excluded.week_visitors;
end $$;
revoke execute on function public.count_visit(date, text, boolean) from public;
grant execute on function public.count_visit(date, text, boolean) to anon, authenticated;

create or replace view public.visitors_by_day with (security_invoker = true) as
  select day, sum(visitors)::int as visitors, sum(new_visitors)::int as new_people,
         sum(visitors - new_visitors)::int as returning_people
  from public.visitor_counts group by day order by day desc;

-- Of the people who first came in a week, how many came back. A week that is not over yet is empty.
create or replace view public.visitors_by_week with (security_invoker = true) as
  with w as (
    select first_week, sum(new_visitors) as new_people, sum(second_day) as came_back,
      sum(week_visitors) filter (where day >= first_week + 7 and day < first_week + 14) as week_1,
      sum(week_visitors) filter (where day >= first_week + 28 and day < first_week + 35) as week_4,
      (now() at time zone 'America/New_York')::date as today
    from public.visitor_counts group by first_week
  )
  select first_week, new_people::int, came_back::int,
    round(100.0 * came_back / nullif(new_people, 0)) as came_back_percent,
    case when today >= first_week + 14 then round(100.0 * coalesce(week_1, 0) / nullif(new_people, 0)) end as back_next_week_percent,
    case when today >= first_week + 35 then round(100.0 * coalesce(week_4, 0) / nullif(new_people, 0)) end as back_after_4_weeks_percent
  from w order by first_week desc;

-- ---------------------------------------------------------------- pages that broke

create table if not exists public.page_crashes (
  day      date not null,
  id       text not null,          -- fingerprint of the columns below, so the same crash is one row
  message  text not null,
  place    text not null,          -- file and line in our code
  page     text not null,
  browser  text not null,          -- name and main version only
  release  text not null,          -- which version of the site
  times    int not null default 1,
  primary key (day, id)
);
alter table public.page_crashes enable row level security;
revoke all on public.page_crashes from anon, authenticated;

create or replace function public.count_crash(message text, place text, page text, browser text, release text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/New_York')::date;
  key text := md5(jsonb_build_array(message, place, page, browser, release)::text);
begin
  if message is null or place is null or page is null or browser is null or release is null
    or length(message) not between 1 and 200 or length(place) > 120 or length(page) > 100
    or length(browser) > 40 or length(release) > 12 then
    raise exception 'not a crash report';
  end if;
  update public.page_crashes c set times = c.times + 1 where c.day = today and c.id = key;
  if found then return; end if;
  -- A flood of fake reports can fill one day's allowance, never the database.
  if (select count(*) from public.page_crashes c where c.day = today) >= 300 then return; end if;
  delete from public.page_crashes c where c.day < today - 90;
  insert into public.page_crashes as c (day, id, message, place, page, browser, release)
  values (today, key, count_crash.message, count_crash.place, count_crash.page, count_crash.browser, count_crash.release)
  on conflict on constraint page_crashes_pkey do update set times = c.times + 1;
end $$;
revoke execute on function public.count_crash(text, text, text, text, text) from public;
grant execute on function public.count_crash(text, text, text, text, text) to anon, authenticated;

create or replace view public.crashes_30_days with (security_invoker = true) as
  select sum(times)::int as times, message, string_agg(distinct page, ', ') as pages,
         string_agg(distinct browser, ', ') as browsers, max(day) as last_day, string_agg(distinct place, ', ') as places
  from public.page_crashes where day > (now() at time zone 'America/New_York')::date - 30
  group by message order by times desc;

revoke all on public.visitors_by_day, public.visitors_by_week, public.crashes_30_days from anon, authenticated;

-- Supabase creates service_role; plain Postgres in CI may not have it.
do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    grant select on public.visitor_counts, public.page_crashes, public.visitors_by_day,
      public.visitors_by_week, public.crashes_30_days to service_role;
  end if;
end $$;
