-- Fixes from the launch check.

-- ---------------------------------------------------------------- prices stay private without a licence

-- The publishable key is in every visitor's browser, so anyone can read this table directly, not
-- only through the site. Rows made from stock prices are public only when the pipeline says so
-- (SHOW_PRICES=on, see "Launching without prices" in docs/ARCHITECTURE.md). Private by default:
-- rows saved before this appear again after the next pipeline run.
alter table public.site_content add column is_public boolean not null default false;
drop policy "public read" on public.site_content;
create policy "public read" on public.site_content for select to anon, authenticated using (is_public);

-- ---------------------------------------------------------------- ending a friendship is final

-- Without this, the removed friend could open the old invite link again and see your days.
create function public.new_code_after_goodbye() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.invites set code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
  where user_id = auth.uid();
  return null;
end $$;
revoke execute on function public.new_code_after_goodbye() from public, anon, authenticated;
create trigger new_code_after_goodbye after delete on public.friendships
  for each row execute function public.new_code_after_goodbye();

-- ---------------------------------------------------------------- leaving removes the login history too

-- Supabase writes the email address of every sign-in to auth.audit_log_entries, and deleting the
-- user leaves those rows behind. If Supabase ever takes this right away, the account still goes:
-- docs/ACCOUNTS.md says to turn that log off.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  begin
    delete from auth.audit_log_entries where payload->>'actor_id' = me::text;
  exception when insufficient_privilege or undefined_table then
    raise warning 'login history not deleted: %', sqlerrm;
  end;
  delete from auth.users where id = me;
end $$;

-- ---------------------------------------------------------------- only the rights we wrote down

-- Older Supabase projects give visitors every right on new tables. Start from none.
revoke all on public.users, public.subscriptions, public.invites, public.diary_entries,
  public.friendships, public.activity_days, public.email_subscriptions, public.site_content
  from anon, authenticated;
grant select on public.users, public.invites, public.diary_entries, public.friendships,
  public.activity_days, public.email_subscriptions to authenticated;
grant update (display_name, watchlist, rules, profile_at) on public.users to authenticated;
grant insert, update on public.diary_entries to authenticated;
grant insert on public.activity_days to authenticated;
grant delete on public.friendships to authenticated;
grant select on public.site_content to anon, authenticated;
