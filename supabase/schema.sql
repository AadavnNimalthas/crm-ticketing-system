-- ============================================================
-- Nimalthas account system · schema v4
-- Run in the Supabase dashboard: SQL Editor -> New query -> Run.
--
-- v4 makes the database the single source of truth for profile and
-- settings data. It RESETS the profiles/user_settings tables (auth
-- users are preserved; profile rows are recreated from auth metadata
-- via the backfill at the bottom). Safe pre-launch.
--
-- Design:
-- - profiles      = identity (name, contact, country, avatar, bio, plan)
-- - user_settings = preferences (notifications), one row per user
-- - auth metadata holds ONLY display_name + avatar_url as a render
--   cache so the header avatar paints without a DB round-trip. The
--   tables below are authoritative; metadata is a 2-field cache.
-- - One account per person: email unique via auth; phone unique here
--   when provided. plan_type is server-controlled (no self-upgrade).
-- - Passwords/billing are never stored here.
-- ============================================================

-- ---------- reset prior versions ----------
-- Drop tables first: this removes their own triggers automatically, so
-- we never reference a table that may not exist yet. The only trigger
-- to drop explicitly lives on auth.users, which always exists.
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.user_settings cascade;
drop table if exists public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.touch_updated_at() cascade;
drop function if exists public.phone_in_use(text) cascade;
drop function if exists public.delete_own_account() cascade;

-- ============================================================
-- profiles
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null default '',
  first_name text not null default '',
  last_name text not null default '',
  display_name text not null default '',
  phone_number text,
  country text not null default '',
  avatar_url text,
  bio text not null default '',
  plan_type text not null default 'community'
    check (plan_type in ('community', 'plus', 'studio_pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- one account per phone number, when a phone is provided
create unique index profiles_phone_unique on public.profiles (phone_number)
  where phone_number is not null;

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles: update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "profiles: insert own" on public.profiles
  for insert with check (auth.uid() = id);

-- users may edit only these columns; plan_type/email/timestamps locked
revoke update on public.profiles from authenticated;
grant update (first_name, last_name, display_name, phone_number, country, avatar_url, bio)
  on public.profiles to authenticated;
grant select, insert on public.profiles to authenticated;

-- ============================================================
-- user_settings
-- ============================================================
create table public.user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  notifications jsonb not null default
    '{"product_updates": true, "release_notes": true, "security_alerts": true, "newsletter": false}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

create policy "settings: read own" on public.user_settings
  for select using (auth.uid() = user_id);

create policy "settings: update own" on public.user_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "settings: insert own" on public.user_settings
  for insert with check (auth.uid() = user_id);

grant select, insert, update on public.user_settings to authenticated;

-- ============================================================
-- updated_at maintenance
-- ============================================================
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute procedure public.touch_updated_at();

create trigger user_settings_touch before update on public.user_settings
  for each row execute procedure public.touch_updated_at();

-- ============================================================
-- auto-provision profile + settings on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full text;
  v_first text;
  v_last text;
begin
  v_full := coalesce(
    new.raw_user_meta_data->>'full_name',
    trim(coalesce(new.raw_user_meta_data->>'first_name', '') || ' ' ||
         coalesce(new.raw_user_meta_data->>'last_name', ''))
  );
  v_first := coalesce(
    new.raw_user_meta_data->>'first_name',
    split_part(v_full, ' ', 1)
  );
  v_last := coalesce(
    new.raw_user_meta_data->>'last_name',
    nullif(trim(substr(v_full, length(split_part(v_full, ' ', 1)) + 1)), '')
  );

  insert into public.profiles
    (id, email, first_name, last_name, display_name, country, phone_number)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(v_first, ''),
    coalesce(v_last, ''),
    coalesce(new.raw_user_meta_data->>'display_name', v_full),
    coalesce(new.raw_user_meta_data->>'country', ''),
    nullif(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- backfill existing auth users (no orphaned accounts)
-- ============================================================
insert into public.profiles
  (id, email, first_name, last_name, display_name, country, phone_number)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'first_name', split_part(coalesce(
    u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'display_name', ''), ' ', 1)),
  coalesce(u.raw_user_meta_data->>'last_name', ''),
  coalesce(u.raw_user_meta_data->>'display_name', u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'country', ''),
  nullif(u.raw_user_meta_data->>'phone', '')
from auth.users u
on conflict (id) do nothing;

insert into public.user_settings (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

-- ============================================================
-- duplicate-phone pre-check for the signup form
-- ============================================================
create or replace function public.phone_in_use(p text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where phone_number = p);
$$;

grant execute on function public.phone_in_use(text) to anon, authenticated;

-- ============================================================
-- self-service account deletion (cascades to both tables)
-- ============================================================
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in.';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

grant execute on function public.delete_own_account() to authenticated;
