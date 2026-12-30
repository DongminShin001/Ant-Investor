-- CI only: checks that people can only reach their own data. Runs after the migrations and
-- rolls everything back. A failed check stops with an error.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com');

create function pg_temp.act_as(who text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000' || who, true) $$;
create function pg_temp.fails(cmd text) returns boolean language plpgsql as
  $$ begin execute cmd; return false; exception when others then return true; end $$;
create temp table codes as select user_id, code from public.invites;
grant select on codes to authenticated;

set local role authenticated;

-- A writes a note and was here today.
select pg_temp.act_as('a');
insert into public.diary_entries (id, day, kind, ticker, reason, created_at, updated_at)
  values ('10000000-0000-0000-0000-000000000001', current_date, 'buy', 'NVDA', 'secret', now(), now());
insert into public.activity_days (day) values (current_date);
update public.users set display_name = 'Ann', watchlist = '{NVDA}', profile_at = now() where id = auth.uid();
select public.set_morning_email(true, 'en');

do $$ begin
  assert (select count(*) from public.diary_entries) = 1, 'A reads own diary';
  assert (select count(*) from public.invites) = 1, 'A sees only the own invite code';
  assert pg_temp.fails($q$insert into public.diary_entries (id, user_id, day, kind, reason, created_at, updated_at)
    values (gen_random_uuid(), '00000000-0000-0000-0000-00000000000b', current_date, 'buy', 'x', now(), now())$q$),
    'cannot write into another diary';
  assert pg_temp.fails($q$insert into public.diary_entries (id, day, kind, reason, created_at, updated_at)
    values (gen_random_uuid(), current_date, 'buy', repeat('x', 5001), now(), now())$q$), 'too long is refused';
  assert pg_temp.fails('select * from public.morning_email_list(current_date)'), 'email list is not for users';
  assert pg_temp.fails('select * from public.email_sends'), 'send log is not for users';
  assert pg_temp.fails('update public.email_subscriptions set token = gen_random_uuid()'), 'subscription only through the function';
  assert public.accept_invite((select code from codes where user_id = auth.uid())) = 'self', 'no self invite';
end $$;

-- An older copy from another device does not win.
update public.diary_entries set reason = 'old copy', updated_at = now() - interval '1 day';
do $$ begin assert (select reason from public.diary_entries) = 'secret', 'newer note stays'; end $$;

-- B is a stranger, then a friend.
select pg_temp.act_as('b');
do $$ begin
  assert (select count(*) from public.diary_entries) = 0, 'stranger cannot read the diary';
  assert (select count(*) from public.activity_days) = 0, 'stranger cannot see days';
  assert public.accept_invite('nope') = 'not_found', 'wrong code';
  assert public.accept_invite((select code from codes where user_id::text like '%a')) = 'ok', 'accept';
  assert public.accept_invite((select code from codes where user_id::text like '%a')) = 'already', 'accept twice';
  assert (select count(*) from public.activity_days) = 1, 'friend sees days';
  assert (select name from public.my_friends()) = 'Ann', 'friend sees the name';
  assert (select count(*) from public.users) = 1, 'friend cannot read the profile';
  assert (select count(*) from public.diary_entries) = 0, 'friend cannot read the diary';
  update public.diary_entries set reason = 'hacked';
end $$;

-- C is not part of that friendship.
select pg_temp.act_as('c');
do $$ begin
  assert (select count(*) from public.friendships) = 0, 'outsider sees no friendships';
  delete from public.friendships;
  assert (select count(*) from public.my_friends()) = 0, 'outsider has no friends';
end $$;

-- Signed out.
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  assert pg_temp.fails('select * from public.diary_entries'), 'anon cannot read diaries';
  assert pg_temp.fails('select * from public.users'), 'anon cannot read profiles';
  assert pg_temp.fails('select * from public.my_friends()'), 'anon cannot list friends';
  assert pg_temp.fails('select public.delete_my_account()'), 'anon cannot delete';
  insert into public.explanation_reports (ticker, day, locale, reason, device)
    values ('NVDA', current_date, 'en', 'cause', gen_random_uuid());
  assert pg_temp.fails('select * from public.explanation_reports'), 'reports can be sent, not read';
  assert pg_temp.fails('select * from public.explanation_reviews'), 'reviews are for the pipeline';
  -- Visits and crashes: visitors add to totals and can do nothing else.
  perform public.count_visit(date_trunc('week', now() at time zone 'America/New_York')::date, 'new', true);
  perform public.count_visit(date_trunc('week', now() at time zone 'America/New_York')::date, 'second', false);
  assert pg_temp.fails($q$select public.count_visit('2026-12-29', 'new', true)$q$), 'a week starts on Monday';
  assert pg_temp.fails($q$select public.count_visit('2099-01-05', 'new', true)$q$), 'no weeks from the future';
  assert pg_temp.fails($q$select public.count_visit(null, 'new', true)$q$), 'no empty week';
  perform public.count_crash('TypeError: x', '', '/stock/NVDA', 'Chrome 143, Windows', 'abc');
  perform public.count_crash('TypeError: x', '', '/stock/NVDA', 'Chrome 143, Windows', 'abc');
  assert pg_temp.fails($q$select public.count_crash(repeat('x', 201), '', '/', '', '')$q$), 'long text is refused';
  assert pg_temp.fails('select * from public.visitor_counts'), 'visitor totals are private';
  assert pg_temp.fails('select * from public.visitors_by_week'), 'the visitor view is private';
  assert pg_temp.fails('select * from public.page_crashes'), 'crashes are private';
  assert pg_temp.fails('select * from public.crashes_30_days'), 'the crash view is private';
  assert pg_temp.fails('insert into public.page_crashes (day) values (current_date)'), 'crashes only through the function';
end $$;

-- The pipeline.
set local role service_role;
do $$
declare t uuid;
begin
  assert (select count(*) from public.morning_email_list(current_date)) = 1, 'one subscriber';
  insert into public.email_sends (user_id, day) select user_id, current_date from public.morning_email_list(current_date);
  assert (select count(*) from public.morning_email_list(current_date)) = 0, 'nobody twice';
  select token into t from public.morning_email_list(current_date + 1);
  perform set_config('test.token', t::text, true);
end $$;

set local role anon;
select public.unsubscribe_email(current_setting('test.token')::uuid);
set local role service_role;
do $$ begin
  assert (select count(*) from public.morning_email_list(current_date + 1)) = 0, 'unsubscribed without signing in';
end $$;

-- Prices stay out of reach until the pipeline marks them public.
insert into public.site_content (key, value) values ('stockPrices', '{}');
insert into public.site_content (key, value, is_public) values ('tickers', '[]', true);
set local role anon;
do $$ begin
  assert (select array_agg(key) from public.site_content) = '{tickers}', 'private rows are hidden from visitors';
  assert pg_temp.fails('update public.site_content set is_public = true'), 'visitors cannot publish';
end $$;

reset role;
do $$ begin
  assert (select (visitors, new_people, returning_people) = (2, 1, 1) from public.visitors_by_day), 'visits per day';
  assert (select (new_people, came_back, came_back_percent) = (1, 1, 100::numeric) from public.visitors_by_week), 'came back';
  assert (select back_next_week_percent is null from public.visitors_by_week), 'no number before the week is over';
  assert (select times from public.crashes_30_days) = 2, 'the same crash is one row';
end $$;

reset role;
do $$ begin
  assert (select reason from public.diary_entries) = 'secret', 'nobody else changed the note';
  assert (select count(*) from public.friendships) = 1, 'outsider could not end the friendship';
end $$;

-- A ends it: B's old link no longer works, and a new one does.
set local role authenticated;
select pg_temp.act_as('a');
delete from public.friendships;
select pg_temp.act_as('b');
do $$ begin
  assert (select count(*) from public.activity_days) = 0, 'no more days after the end';
  assert public.accept_invite((select code from codes where user_id::text like '%a')) = 'not_found', 'old link is dead';
end $$;
select pg_temp.act_as('a');
do $$ begin
  assert (select code from public.invites) <> (select code from codes where user_id = auth.uid()), 'new link';
  assert public.accept_invite((select code from codes where user_id::text like '%b')) = 'ok', 'can connect again';
end $$;

-- Leaving removes everything.
reset role;
insert into auth.audit_log_entries (payload) select json_build_object('actor_id', id, 'actor_username', email) from auth.users;
set local role authenticated;
select public.delete_my_account();
reset role;
do $$ begin
  assert (select count(*) from public.diary_entries) + (select count(*) from public.friendships)
    + (select count(*) from public.activity_days) + (select count(*) from public.email_subscriptions)
    + (select count(*) from public.email_sends) = 0, 'nothing left after leaving';
  assert (select count(*) from auth.audit_log_entries where payload::text like '%a@example.com%') = 0, 'login history is gone';
  assert (select count(*) from auth.audit_log_entries) = 2, 'the login history of others stays';
end $$;

rollback;
