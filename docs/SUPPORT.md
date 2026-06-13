# Support & Newsletter Systems

## Support (Phase 1, shipped)

Built from the support-intelligence design report, scoped to what's
valuable for a pre-launch beta. The report's later phases are
intentionally deferred (see below).

**Shipped**
- Searchable self-service FAQ (`lib/faq.ts`, client-side search on a
  small curated set — no DB/embeddings needed at this size).
- Known-issues board (`lib/faq.ts`, curated).
- Account-tied support tickets with a message thread
  (`supabase/support-schema.sql`): `support_tickets` + `ticket_messages`,
  RLS-isolated per user, plan-based priority assigned server-side
  (community→normal, plus→high, studio_pro→urgent).
- `SupportHub` drives FAQ search and ticket create/list/view/reply for
  signed-in users; signed-out users are prompted to sign in.
- New tickets notify `support@` via `/api/support-notify`.

**Deferred (Phase 2/3, document before building)**
- pgvector embeddings + semantic AI search over the KB.
- Claude RAG assistant and AI ticket triage/auto-tagging.
- Public known-issue upvoting, community forum, feature voting board.
- Analytics dashboards (deflection, MTTR, CSAT), app telemetry
  ingestion, SLA routing.
These are real future work, not stubs. Add them when ticket volume and
content justify the operational cost.

**Setup:** run `supabase/support-schema.sql` in the SQL Editor (after
`schema.sql` v4). A staff reply UI is future work; until then, staff can
respond by inserting `ticket_messages` rows (is_staff = true) via the
Supabase dashboard.

## Newsletter (weekly blog email)

The blog is free to read; this is an optional opt-in to receive it.

**Flow:** subscribe form on `/blog` -> `/api/newsletter/subscribe`
(double opt-in: stores unconfirmed + token, emails a confirm link) ->
`/api/newsletter/confirm` -> confirmed. Every blog email carries a
one-click `/api/newsletter/unsubscribe` link. The subscriber list is
RLS-locked; subscribe/confirm/unsubscribe go through security-definer
functions; only the service role can read the list (for sending).

**Sending:** `/api/newsletter/send` emails the latest published blog to
all confirmed subscribers via the Resend batch API. Protected by
`Authorization: Bearer <CRON_SECRET>`. A Vercel Cron (`vercel.json`)
calls it every Friday 14:00 UTC (07:00 PT). Test mode:
`POST /api/newsletter/send?test=you@email.com` with the bearer sends one
preview to that address (and previews the next scheduled blog if none is
live yet).

**Setup**
1. Run `supabase/newsletter-schema.sql` in the SQL Editor.
2. Add env vars (`.env.local` and Vercel):
   - `SUPABASE_SERVICE_ROLE_KEY` (Supabase -> Project Settings -> API ->
     service_role secret) — server-only, never NEXT_PUBLIC.
   - `CRON_SECRET` (any long random string; Vercel auto-sends it as the
     bearer on cron runs).
3. Optional: an ImprovMX alias `blog@ -> your inbox` so replies to blog
   emails reach you (sending as blog@ already works via the verified
   domain).
