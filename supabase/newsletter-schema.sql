-- ============================================================
-- Nimalthas blog newsletter · opt-in mailing list
-- Run in the Supabase dashboard: SQL Editor -> New query -> Run.
-- Additive; safe to re-run.
--
-- The blog itself stays free to read. This is a separate, optional
-- subscription so people can receive the weekly Friday blog by email.
-- Double opt-in: subscribing stores an unconfirmed row + token and
-- sends a confirmation email; only confirmed addresses are mailed.
--
-- The subscriber list is NOT readable by anon/authenticated (RLS with
-- no policies = locked). Subscribe/confirm/unsubscribe go through the
-- security-definer functions below. Sending reads the list with the
-- service-role key, server-side only (app/api/newsletter/send).
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.newsletter_subscribers (
  email text primary key,
  token uuid not null default gen_random_uuid(),
  confirmed boolean not null default false,
  source text not null default 'blog',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

alter table public.newsletter_subscribers enable row level security;
-- no policies: direct client access is denied; functions below mediate.

-- ---------- subscribe: returns the token so the API can email it ----------
create or replace function public.newsletter_subscribe(p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_token uuid;
begin
  if length(v_email) > 200 or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address.';
  end if;

  insert into public.newsletter_subscribers (email)
  values (v_email)
  on conflict (email) do update set email = excluded.email
  returning token into v_token;

  return v_token;
end;
$$;

grant execute on function public.newsletter_subscribe(text) to anon, authenticated;

-- ---------- confirm ----------
create or replace function public.newsletter_confirm(p_token uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  update public.newsletter_subscribers
    set confirmed = true, confirmed_at = now()
    where token = p_token
    returning email into v_email;
  return v_email; -- null if no match
end;
$$;

grant execute on function public.newsletter_confirm(uuid) to anon, authenticated;

-- ---------- unsubscribe ----------
create or replace function public.newsletter_unsubscribe(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.newsletter_subscribers where token = p_token;
end;
$$;

grant execute on function public.newsletter_unsubscribe(uuid) to anon, authenticated;

-- ---------- recipients for the Friday send ----------
-- Two opt-in sources, merged and de-duplicated by email:
--   1. blog-form subscribers who confirmed (double opt-in), with their
--      one-click unsubscribe token.
--   2. signed-in users who switched on the "newsletter" toggle in their
--      account settings (user_settings.notifications.newsletter = true);
--      these have no token and manage it from settings, so token is null.
-- service_role only (the send route reads it server-side).
create or replace function public.newsletter_recipients()
returns table (email text, token uuid)
language sql
security definer
set search_path = public
as $$
  select s.email, s.token
    from public.newsletter_subscribers s
    where s.confirmed = true
  union
  select lower(p.email), null::uuid
    from public.profiles p
    join public.user_settings us on us.user_id = p.id
    where coalesce((us.notifications->>'newsletter')::boolean, false) = true
      and p.email <> ''
      and lower(p.email) not in (
        select email from public.newsletter_subscribers where confirmed = true
      );
$$;

revoke execute on function public.newsletter_recipients() from anon, authenticated;
grant execute on function public.newsletter_recipients() to service_role;
