-- Ant Investor initial schema (Phase 1).
--
-- Who writes what:
--   * The pipeline writes market data with the service_role key (bypasses RLS).
--   * The web app reads public market data with the anon key (read-only RLS).
--   * Signed-in users can read their own profile and subscription only.
-- Users never trigger writes to market tables, so a traffic spike cannot
-- create AI or database write costs.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- market data

create table public.tickers (
  symbol        text primary key check (symbol ~ '^[A-Z0-9.\-]{1,12}$'),
  name          text not null,
  exchange      text,
  sector        text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.price_snapshots (
  id              bigint generated always as identity primary key,
  ticker          text not null references public.tickers(symbol) on delete cascade,
  price           numeric(14, 4) not null check (price > 0),
  change_pct      numeric(8, 4) not null,
  volume          bigint not null check (volume >= 0),
  avg_volume_20d  bigint check (avg_volume_20d >= 0),
  captured_at     timestamptz not null,
  unique (ticker, captured_at)
);
create index price_snapshots_ticker_time_idx
  on public.price_snapshots (ticker, captured_at desc);

create table public.ai_summaries (
  id                bigint generated always as identity primary key,
  ticker            text not null references public.tickers(symbol) on delete cascade,
  easy_summary      text not null,
  advanced_summary  text not null,
  drivers           jsonb not null default '[]'::jsonb,
  sentiment         text not null check (sentiment in ('bullish', 'bearish', 'neutral')),
  price_at_summary  numeric(14, 4) not null,
  trigger_reason    text not null,   -- no_summary_yet | new_news | stale | price_move | volume_spike
  model             text not null,   -- e.g. gemini-flash, groq-llama
  created_at        timestamptz not null default now()
);
create index ai_summaries_ticker_time_idx
  on public.ai_summaries (ticker, created_at desc);

create table public.macro_indicators (
  series_id    text not null,        -- FRED series, e.g. CPIAUCSL, DGS10
  observed_on  date not null,
  value        numeric not null,
  fetched_at   timestamptz not null default now(),
  primary key (series_id, observed_on)
);

create table public.econ_calendar (
  id            bigint generated always as identity primary key,
  event         text not null,
  country       text not null,
  scheduled_at  timestamptz not null,
  impact        text,
  actual        text,
  forecast      text,
  previous      text,
  unique (event, country, scheduled_at)
);
create index econ_calendar_time_idx on public.econ_calendar (scheduled_at);

-- ---------------------------------------------------------------- accounts

create table public.users (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  preferred_mode text not null default 'easy' check (preferred_mode in ('easy', 'advanced')),
  watchlist     text[] not null default '{}',
  created_at    timestamptz not null default now()
);

create table public.subscriptions (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references public.users(id) on delete cascade,
  plan                    text not null default 'ad_free' check (plan in ('ad_free')),
  status                  text not null check (status in ('active', 'trialing', 'past_due', 'canceled')),
  provider                text not null check (provider in ('stripe', 'app_store', 'play_store')),
  provider_customer_id    text,
  provider_subscription_id text unique,
  current_period_end      timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions (user_id);

-- ---------------------------------------------------------------- row level security

alter table public.tickers          enable row level security;
alter table public.price_snapshots  enable row level security;
alter table public.ai_summaries     enable row level security;
alter table public.macro_indicators enable row level security;
alter table public.econ_calendar    enable row level security;
alter table public.users            enable row level security;
alter table public.subscriptions    enable row level security;

-- Public market data: anyone may read, nobody but service_role may write.
create policy "public read" on public.tickers          for select to anon, authenticated using (true);
create policy "public read" on public.price_snapshots  for select to anon, authenticated using (true);
create policy "public read" on public.ai_summaries     for select to anon, authenticated using (true);
create policy "public read" on public.macro_indicators for select to anon, authenticated using (true);
create policy "public read" on public.econ_calendar    for select to anon, authenticated using (true);

-- Profiles: a user can see and edit only their own row.
create policy "own profile read"   on public.users for select to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.users for insert to authenticated with check (auth.uid() = id);
create policy "own profile update" on public.users for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Subscriptions: read own only. Writes come from the Stripe/IAP webhook (service_role).
create policy "own subscription read" on public.subscriptions for select to authenticated
  using (auth.uid() = user_id);

-- Latest summary per ticker, handy for the cache-miss fallback path.
create view public.latest_summaries with (security_invoker = true) as
  select distinct on (ticker) *
  from public.ai_summaries
  order by ticker, created_at desc;
