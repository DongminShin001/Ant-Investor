-- Diary, streaks with friends, morning email.
--
-- Who can see what:
--   * Diary: only its owner. Friends never see it.
--   * Active days: the owner and their friends (only "was here that day", nothing else).
--   * Email list: only the owner; sending is done by the pipeline (service_role).
-- New Supabase projects no longer expose new tables by default, so every grant is written out.

-- ---------------------------------------------------------------- profile

alter table public.users
  add column rules text[] not null default '{}'
    check (cardinality(rules) <= 10 and length(array_to_string(rules, '')) <= 1200),
  add column profile_at timestamptz,   -- when watchlist or rules last changed on a device
  add constraint users_name_length check (length(display_name) <= 24),
  add constraint users_watchlist_size check (cardinality(watchlist) <= 200);

grant select on public.users to authenticated;
grant update (display_name, watchlist, rules, profile_at) on public.users to authenticated;

create table public.invites (
  user_id  uuid primary key references public.users(id) on delete cascade,
  code     text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
);
alter table public.invites enable row level security;
create policy "own invite read" on public.invites for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.invites to authenticated;

-- Every new sign-in gets a profile and an invite code.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id) values (new.id) on conflict do nothing;
  insert into public.invites (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.users (id) select id from auth.users on conflict do nothing;
insert into public.invites (user_id) select id from public.users on conflict do nothing;

-- ---------------------------------------------------------------- diary

create table public.diary_entries (
  id          uuid primary key,          -- made on the device, so notes work offline
  user_id     uuid not null default auth.uid() references public.users(id) on delete cascade,
  day         date not null,
  kind        text not null check (kind in ('buy', 'sell', 'hold', 'plan', 'change')),
  ticker      text check (ticker ~ '^[A-Z0-9.\-]{1,12}$'),
  reason      text not null default '' check (length(reason) <= 5000),
  mood        text check (mood in ('calm', 'sure', 'unsure', 'scared', 'fomo')),
  plan        text not null default '' check (length(plan) <= 2000),
  price       numeric(14, 4) check (price > 0),
  market      jsonb check (length(market::text) <= 3000),  -- what the app said that day
  kept        text check (kept in ('yes', 'partly', 'no')),
  lesson      text not null default '' check (length(lesson) <= 1000),
  deleted     boolean not null default false,
  created_at  timestamptz not null,
  updated_at  timestamptz not null,
  -- Deleting wipes the words; the empty row only tells other devices to delete too.
  check (not deleted or (reason = '' and plan = '' and lesson = '' and market is null
                         and price is null and ticker is null and mood is null and kept is null))
);
create index diary_entries_user_idx on public.diary_entries (user_id, day desc);

create function public.guard_diary_entry() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- An old copy from another device never replaces a newer one.
    if new.updated_at < old.updated_at then return old; end if;
  elsif not exists (select from public.diary_entries where id = new.id)
    and (select count(*) from public.diary_entries where user_id = new.user_id) >= 3000 then
    raise exception 'diary is full';
  end if;
  return new;
end $$;
create trigger guard_diary_entry before insert or update on public.diary_entries
  for each row execute function public.guard_diary_entry();

alter table public.diary_entries enable row level security;
create policy "own diary read"   on public.diary_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "own diary insert" on public.diary_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own diary update" on public.diary_entries for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.diary_entries to authenticated;

-- ---------------------------------------------------------------- friends and streaks

create table public.friendships (
  user_a      uuid not null references public.users(id) on delete cascade,
  user_b      uuid not null references public.users(id) on delete cascade,
  invited_by  uuid not null,
  is_new_user boolean not null,          -- the invited person had just signed up
  created_at  timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b and invited_by in (user_a, user_b))
);
create index friendships_b_idx on public.friendships (user_b);
alter table public.friendships enable row level security;
create policy "own friendships read" on public.friendships for select to authenticated
  using ((select auth.uid()) in (user_a, user_b));
create policy "either side can end it" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (user_a, user_b));
grant select, delete on public.friendships to authenticated;

create table public.activity_days (
  user_id  uuid not null default auth.uid() references public.users(id) on delete cascade,
  day      date not null,
  primary key (user_id, day)
);
alter table public.activity_days enable row level security;
create policy "own and friends' days read" on public.activity_days for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select from public.friendships f
      where (f.user_a = (select auth.uid()) and f.user_b = activity_days.user_id)
         or (f.user_b = (select auth.uid()) and f.user_a = activity_days.user_id)
    )
  );
create policy "own days insert" on public.activity_days for insert to authenticated
  with check ((select auth.uid()) = user_id and day between current_date - 400 and current_date + 1);
grant select, insert on public.activity_days to authenticated;

create function public.accept_invite(invite_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  friend uuid;
begin
  if me is null then return 'signed_out'; end if;
  select user_id into friend from public.invites where code = invite_code;
  if friend is null then return 'not_found'; end if;
  if friend = me then return 'self'; end if;
  if exists (select from public.friendships where user_a = least(me, friend) and user_b = greatest(me, friend)) then
    return 'already';
  end if;
  if (select count(*) from public.friendships where me in (user_a, user_b)) >= 50
     or (select count(*) from public.friendships where friend in (user_a, user_b)) >= 50 then
    return 'full';
  end if;
  insert into public.friendships (user_a, user_b, invited_by, is_new_user)
  values (least(me, friend), greatest(me, friend), friend,
          (select created_at > now() - interval '7 days' from public.users where id = me))
  on conflict do nothing;
  return 'ok';
end $$;

-- Names only: the users table also holds private things, so friends never read it directly.
create function public.my_friends() returns table (friend_id uuid, name text, joined_by_me boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, u.display_name, f.invited_by = auth.uid() and f.is_new_user
  from public.friendships f
  join public.users u on u.id = case when f.user_a = auth.uid() then f.user_b else f.user_a end
  where auth.uid() in (f.user_a, f.user_b)
  order by f.created_at
$$;

-- ---------------------------------------------------------------- morning email

create table public.email_subscriptions (
  user_id       uuid primary key references public.users(id) on delete cascade,
  active        boolean not null,
  locale        text not null check (locale in ('en', 'ko')),
  token         uuid not null unique default gen_random_uuid(),  -- for unsubscribe links, no sign-in needed
  consented_at  timestamptz not null default now(),
  stopped_at    timestamptz
);
alter table public.email_subscriptions enable row level security;
create policy "own subscription read" on public.email_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.email_subscriptions to authenticated;

-- One row per person and market day, so nobody gets the same email twice.
create table public.email_sends (
  user_id     uuid not null references public.users(id) on delete cascade,
  day         date not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.email_sends enable row level security;
revoke all on public.email_sends from anon, authenticated;

create function public.set_morning_email(wanted boolean, lang text) returns void
language sql security definer set search_path = '' as $$
  insert into public.email_subscriptions as s (user_id, active, locale)
  values (auth.uid(), wanted, lang)
  on conflict (user_id) do update set
    active = wanted,
    locale = lang,
    consented_at = case when wanted and not s.active then now() else s.consented_at end,
    stopped_at = case when wanted then null else coalesce(s.stopped_at, now()) end
$$;

-- Works from the link alone. Says nothing about whether the token exists.
create function public.unsubscribe_email(link_token uuid) returns void
language sql security definer set search_path = '' as $$
  update public.email_subscriptions set active = false, stopped_at = now()
  where token = link_token and active
$$;

-- Everyone who should get the email for this market day and has not yet. Pipeline only.
create function public.morning_email_list(market_day date)
returns table (user_id uuid, email text, locale text, token uuid, tickers text[], invite_code text)
language sql stable security definer set search_path = '' as $$
  select s.user_id, a.email::text, s.locale, s.token, u.watchlist, i.code
  from public.email_subscriptions s
  join auth.users a on a.id = s.user_id
  join public.users u on u.id = s.user_id
  join public.invites i on i.user_id = s.user_id
  where s.active and a.email is not null
    and not exists (select from public.email_sends e where e.user_id = s.user_id and e.day = market_day)
  order by s.consented_at
$$;

-- ---------------------------------------------------------------- leaving

-- Removes the account and, through the foreign keys, everything stored with it.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

-- Postgres and Supabase let everyone call new functions unless told otherwise.
revoke execute on function
  public.accept_invite(text), public.my_friends(), public.set_morning_email(boolean, text),
  public.unsubscribe_email(uuid), public.morning_email_list(date), public.delete_my_account()
  from public, anon, authenticated;
grant execute on function
  public.accept_invite(text), public.my_friends(), public.set_morning_email(boolean, text),
  public.delete_my_account()
  to authenticated;
grant execute on function public.unsubscribe_email(uuid) to anon, authenticated;

do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    grant execute on function public.morning_email_list(date) to service_role;
    grant select, insert, delete on public.email_sends to service_role;
  end if;
end $$;
