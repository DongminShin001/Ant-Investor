-- Run ONCE, by hand, in the Supabase SQL Editor, before connecting GitHub to Supabase.
--
-- The first five migration files were pasted by hand, and Supabase does not remember pasted
-- files. Without this it would run them again and fail. This script:
--   1. checks that everything the five files create is really there, and changes nothing if not;
--   2. then writes the five files into Supabase's list of finished migrations.
-- It never touches your tables or data. Running it again is harmless.
-- Later migration files run by themselves after a merge to main. Do not add them here.

do $check$
declare
  gaps text;
  strangers text;
begin
  with expected (file, kind, names) as (values
    -- "table" also covers views.
    ('20261214000000_init', 'table', array['tickers', 'price_snapshots', 'ai_summaries',
      'macro_indicators', 'econ_calendar', 'users', 'subscriptions', 'latest_summaries']),
    ('20261214000000_init', 'locked', array['tickers', 'price_snapshots', 'ai_summaries',
      'macro_indicators', 'econ_calendar', 'users', 'subscriptions']),
    ('20261214000000_init', 'index', array['price_snapshots_ticker_time_idx',
      'ai_summaries_ticker_time_idx', 'econ_calendar_time_idx', 'subscriptions_user_idx']),
    ('20261214000000_init', 'policy', array['tickers: public read', 'price_snapshots: public read',
      'ai_summaries: public read', 'macro_indicators: public read', 'econ_calendar: public read',
      'users: own profile read', 'users: own profile insert', 'users: own profile update',
      'subscriptions: own subscription read']),

    ('20261222000000_site_content', 'table', array['site_content', 'content_checks']),
    ('20261222000000_site_content', 'locked', array['site_content', 'content_checks']),
    ('20261222000000_site_content', 'index', array['content_checks_time_idx']),
    ('20261222000000_site_content', 'policy', array['site_content: public read']),
    ('20261222000000_site_content', 'right', array['service_role insert site_content',
      'service_role insert content_checks']),

    ('20261228000000_trust', 'table', array['explanation_reports', 'explanation_reviews',
      'explanation_report_counts']),
    ('20261228000000_trust', 'locked', array['explanation_reports', 'explanation_reviews']),
    ('20261228000000_trust', 'index', array['explanation_reports_time_idx',
      'explanation_reports_day_idx', 'explanation_reviews_week_idx']),
    ('20261228000000_trust', 'policy', array['explanation_reports: anyone can report']),
    ('20261228000000_trust', 'function', array['limit_explanation_reports', 'stamp_explanation_review']),
    ('20261228000000_trust', 'trigger', array['limit_explanation_reports', 'stamp_explanation_review']),
    ('20261228000000_trust', 'right', array['service_role select explanation_reports',
      'service_role insert explanation_reviews', 'service_role select explanation_report_counts']),

    ('20261228100000_diary_streaks_email', 'table', array['invites', 'diary_entries', 'friendships',
      'activity_days', 'email_subscriptions', 'email_sends']),
    ('20261228100000_diary_streaks_email', 'locked', array['invites', 'diary_entries', 'friendships',
      'activity_days', 'email_subscriptions', 'email_sends']),
    ('20261228100000_diary_streaks_email', 'column', array['users.rules', 'users.profile_at']),
    ('20261228100000_diary_streaks_email', 'index', array['diary_entries_user_idx', 'friendships_b_idx']),
    ('20261228100000_diary_streaks_email', 'policy', array['invites: own invite read',
      'diary_entries: own diary read', 'diary_entries: own diary insert',
      'diary_entries: own diary update', 'friendships: own friendships read',
      'friendships: either side can end it', 'activity_days: own and friends'' days read',
      'activity_days: own days insert', 'email_subscriptions: own subscription read']),
    ('20261228100000_diary_streaks_email', 'function', array['handle_new_user', 'guard_diary_entry',
      'accept_invite', 'my_friends', 'set_morning_email', 'unsubscribe_email', 'morning_email_list',
      'delete_my_account']),
    ('20261228100000_diary_streaks_email', 'trigger', array['on_auth_user_created', 'guard_diary_entry']),
    ('20261228100000_diary_streaks_email', 'right', array['service_role insert email_sends']),
    ('20261228100000_diary_streaks_email', 'may call', array['authenticated accept_invite(text)',
      'authenticated my_friends()', 'authenticated set_morning_email(boolean,text)',
      'authenticated delete_my_account()', 'anon unsubscribe_email(uuid)',
      'service_role morning_email_list(date)']),
    ('20261228100000_diary_streaks_email', 'may not call', array['anon morning_email_list(date)',
      'authenticated morning_email_list(date)', 'anon my_friends()']),

    ('20261229000000_launch_check', 'column', array['site_content.is_public']),
    ('20261229000000_launch_check', 'function', array['new_code_after_goodbye']),
    ('20261229000000_launch_check', 'trigger', array['new_code_after_goodbye']),
    ('20261229000000_launch_check', 'new version of', array['site_content: public read', 'delete_my_account']),
    ('20261229000000_launch_check', 'right', array['authenticated select users',
      'authenticated select invites', 'authenticated select diary_entries',
      'authenticated insert diary_entries', 'authenticated update diary_entries',
      'authenticated select friendships', 'authenticated delete friendships',
      'authenticated select activity_days', 'authenticated insert activity_days',
      'authenticated select email_subscriptions', 'anon select site_content',
      'authenticated select site_content']),
    ('20261229000000_launch_check', 'no right', array['anon select users', 'authenticated insert users',
      'authenticated select subscriptions', 'anon select invites', 'anon select diary_entries',
      'authenticated delete diary_entries', 'anon select friendships', 'authenticated insert friendships',
      'anon select activity_days', 'anon select email_subscriptions', 'authenticated update email_subscriptions',
      'anon insert site_content', 'authenticated update site_content'])
  ),
  item as (
    select file, kind, name, split_part(name, ' ', 1) as a, split_part(name, ' ', 2) as b,
           split_part(name, ' ', 3) as c, to_regclass('public.' || split_part(name, ' ', 3)) as rel
    from expected, unnest(names) as name
  ),
  missing as (
    select file, kind || ' ' || name as what from item
    where not coalesce(case kind
      when 'table' then to_regclass('public.' || name) is not null
      when 'locked' then (select relrowsecurity from pg_class where oid = to_regclass('public.' || name))
      when 'index' then to_regclass('public.' || name) is not null
      when 'column' then exists (select from information_schema.columns
        where table_schema = 'public' and table_name || '.' || column_name = name)
      when 'policy' then exists (select from pg_policies
        where schemaname = 'public' and tablename || ': ' || policyname = name)
      when 'function' then exists (select from pg_proc
        where pronamespace = 'public'::regnamespace and proname = name)
      when 'trigger' then exists (select from pg_trigger where tgname = name and not tgisinternal)
      when 'right' then case when rel is not null then has_table_privilege(a, rel, b) end
      when 'no right' then case when rel is not null then not has_table_privilege(a, rel, b) end
      when 'may call' then case when to_regprocedure('public.' || b) is not null
        then has_function_privilege(a, to_regprocedure('public.' || b), 'execute') end
      when 'may not call' then case when to_regprocedure('public.' || b) is not null
        then not has_function_privilege(a, to_regprocedure('public.' || b), 'execute') end
      when 'new version of' then case name
        when 'delete_my_account' then exists (select from pg_proc
          where pronamespace = 'public'::regnamespace and proname = name and prosrc like '%audit_log_entries%')
        else exists (select from pg_policies
          where schemaname = 'public' and tablename = 'site_content' and qual like '%is_public%') end
    end, false)
  )
  select string_agg(line, e'\n' order by line) into gaps from (
    select file || '.sql: ' || count(*) || ' missing, for example ' || min(what) as line
    from missing group by file
  ) as per_file;

  if gaps is not null then
    raise exception using message = e'NOT READY. Nothing was changed. Send this whole message to Claude.\n' || gaps;
  end if;

  -- The same table Supabase's own tools make.
  create schema if not exists supabase_migrations;
  create table if not exists supabase_migrations.schema_migrations (version text not null primary key);
  alter table supabase_migrations.schema_migrations
    add column if not exists statements text[], add column if not exists name text;

  -- An entry without a file in GitHub makes Supabase's automatic run stop.
  select string_agg(version, ', ') into strangers from supabase_migrations.schema_migrations
  where version not in ('20261214000000', '20261222000000', '20261228000000', '20261228100000', '20261229000000')
    -- When this already ran, later entries are normal.
    and not exists (select from supabase_migrations.schema_migrations where version = '20261229000000');
  if strangers is not null then
    raise exception using message =
      'NOT READY. Nothing was changed. Send this to Claude. Unknown entries: ' || strangers;
  end if;

  insert into supabase_migrations.schema_migrations (version, name) values
    ('20261214000000', 'init'),
    ('20261222000000', 'site_content'),
    ('20261228000000', 'trust'),
    ('20261228100000', 'diary_streaks_email'),
    ('20261229000000', 'launch_check')
  on conflict (version) do nothing;
end
$check$;

select version, name, 'done' as status from supabase_migrations.schema_migrations order by version;
