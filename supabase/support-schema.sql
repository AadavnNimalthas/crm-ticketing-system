-- ============================================================
-- Nimalthas support system · Phase 1
-- Run in the Supabase dashboard: SQL Editor -> New query -> Run.
-- Additive and idempotent: safe to run after schema.sql (v4) and
-- safe to re-run.
--
-- Scope (Phase 1 of the support intelligence design):
--   - support_tickets: account-tied tickets, RLS-isolated per user
--   - ticket_messages: the conversation thread (user + staff)
--   - plan-based priority assigned server-side on insert
-- Deferred to later phases (documented in docs/SUPPORT.md): pgvector
-- semantic search, AI triage/RAG, public known-issue upvoting,
-- community forum, analytics dashboards, app telemetry ingestion.
-- FAQ + known issues are curated static content (lib/faq.ts), not DB.
-- ============================================================

-- ---------- reset ----------
-- Drop tables first: this removes their triggers automatically, so we
-- never reference a table that may not exist yet on a first run.
drop table if exists public.ticket_messages cascade;
drop table if exists public.support_tickets cascade;
drop function if exists public.assign_ticket_priority() cascade;
drop function if exists public.advance_ticket_on_message() cascade;

-- ============================================================
-- support_tickets
-- ============================================================
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  subject text not null,
  product text not null default 'Chroma',
  category text not null default 'General',
  description text not null,
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'awaiting_reply', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index support_tickets_user_idx on public.support_tickets (user_id);
create index support_tickets_status_idx on public.support_tickets (status);

alter table public.support_tickets enable row level security;

-- users see and create only their own tickets; status/priority are
-- staff/trigger controlled, so no user UPDATE policy is granted
create policy "tickets: read own" on public.support_tickets
  for select using (auth.uid() = user_id);

create policy "tickets: insert own" on public.support_tickets
  for insert with check (auth.uid() = user_id);

grant select, insert on public.support_tickets to authenticated;

-- ============================================================
-- ticket_messages (the thread)
-- ============================================================
create table public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets on delete cascade,
  sender_id uuid references auth.users on delete set null,
  body text not null,
  is_staff boolean not null default false,
  created_at timestamptz not null default now()
);

create index ticket_messages_ticket_idx on public.ticket_messages (ticket_id);

alter table public.ticket_messages enable row level security;

-- read messages on a ticket you own; write non-staff messages to it
create policy "messages: read own ticket" on public.ticket_messages
  for select using (
    exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

create policy "messages: insert own ticket" on public.ticket_messages
  for insert with check (
    sender_id = auth.uid()
    and is_staff = false
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

grant select, insert on public.ticket_messages to authenticated;

-- ============================================================
-- plan-based priority (server-authoritative, set on insert)
-- community -> normal, plus -> high, studio_pro -> urgent
-- ============================================================
create or replace function public.assign_ticket_priority()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
begin
  select plan_type into v_plan from public.profiles where id = new.user_id;
  new.priority := case coalesce(v_plan, 'community')
    when 'studio_pro' then 'urgent'
    when 'plus' then 'high'
    else 'normal'
  end;
  return new;
end;
$$;

create trigger on_ticket_created
  before insert on public.support_tickets
  for each row execute procedure public.assign_ticket_priority();

-- keep updated_at fresh on ticket changes (reuses touch_updated_at from
-- schema.sql v4; defined here defensively if run standalone)
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists support_tickets_touch on public.support_tickets;
create trigger support_tickets_touch
  before update on public.support_tickets
  for each row execute procedure public.touch_updated_at();

-- ============================================================
-- automatic status flow: every new message advances the ticket
--   staff reply  -> 'awaiting_reply' (the ball is in the user's court)
--   user reply   -> 'in_progress'   (back to the support queue)
-- and the ticket's updated_at is bumped so it sorts to the top.
-- This means status is maintained automatically; no manual changes.
-- ============================================================
create or replace function public.advance_ticket_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.support_tickets
    set status = case
          when new.is_staff then 'awaiting_reply'
          else 'in_progress'
        end,
        updated_at = now()
    where id = new.ticket_id
      and status not in ('resolved', 'closed');
  return new;
end;
$$;

create trigger on_ticket_message
  after insert on public.ticket_messages
  for each row execute procedure public.advance_ticket_on_message();
