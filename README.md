# Nimalthas Imaging Enhancers

The public website for Nimalthas Imaging Enhancers — a cinematic software
index for intelligent imaging tools. Built with Next.js (App Router),
TypeScript, and Motion. All pages are statically prerendered and Vercel-ready.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (all routes static)
```

## Structure

- `app/` — pages: home, color-science, chroma (+ community/plus), pricing,
  demo, news, blog, support, contact, studio-hub, legal
- `components/` — Header (index overlay), Footer, Reveal, PageHero,
  BeforeAfterSlider, GradeSelector, ContactForm, BlogIndex, and `visuals.tsx`
  (animated SVG instruments: histogram, RGB waveform, anti-clipper curve,
  RAW frame, ecosystem diagram)
- `lib/content.ts` — navigation index
- `lib/blog.ts` — the Blog publishing queue. Publish modes: draft /
  scheduled / published / instant. Scheduled essays go live automatically
  at their `publishDate` (Fridays 07:00 Pacific) via ISR revalidation; no
  redeploy needed. Read times are computed from body length. To publish a
  draft: write its body, set `publishMode: "scheduled"` and a Friday
  `publishDate`
- `lib/news.ts` — the News development journal: full structured articles
  (blocks: lead, p, h2, list, quote, image) rendered by `ArticleBody` at
  `/news/[slug]`. Add a new post by appending one object to the array;
  images go in `public/news/`
- `app/globals.css` — the design system (palette tokens, type scale, grain,
  sensor grid, panels, motion)

## Brand notes

Corporate accent is **Photon 555 Lime `#C8E04E`** — the wavelength of peak
human visual sensitivity ("the speed of sight"). It owns all site chrome:
CTAs, index menu, section labels, frame corners.

Product hues (used only for product identity):
- **Chroma** — neon violet `#8A63FF` (+ rainbow spectrum as secondary motif) — Nimalthas Color Science Enhancers
- **Spectra** — neon sky `#4EC9FF` — Nimalthas Resolution Enhancers (name provisional)
- **Luma** — tungsten yellow `#F3B33E` — Nimalthas Lighting Enhancers
- Signal Red for clipping/warnings, Deep Green for success states.

Only **Chroma** is announced (Beta 2 in development). `/lighting` (Luma),
`/resolution` (Spectra), and `/studio-hub` are fully built but hidden: not in
the nav index, footer, or homepage flow, and `robots: noindex`. To unhide
one, add it to `navLinks` in `lib/content.ts` and remove the `robots` block
in its `page.tsx`.

The index menu is grouped: 01 Company · 02 Color Science (Chroma, Demo,
Pricing, Community, Plus) · 03 News · 04 Blog · 05 Support.

The company logo (`components/Logo.tsx`) is the AVT aperture mark — inner
ring, eight radial rays, outer ring — always rendered simple white for the
corporation; the apps use their own colored versions.

## Accounts (Supabase)

The user system at `/account` uses Supabase managed auth (email + password
with email confirmation). We do not roll our own auth on purpose: hashing,
sessions, and verification stay Supabase's responsibility.

Setup:
1. Create a free project at supabase.com (free tier: 50k monthly users,
   500MB Postgres; first paid tier $25/mo)
2. Authentication → Providers → enable Email, keep "Confirm email" on
3. `cp .env.local.example .env.local` and paste the Project URL + the
   publishable key (`sb_publishable_...`, Supabase's new name for the anon
   key; safe in the browser, data access is governed by row-level security)
4. On Vercel, add the same two env vars in Project Settings

Until the keys exist, `/account` renders with a visible "service not
connected" notice and fails gracefully.

Signup collects first name, last name, and phone. One account per person:
emails are unique via Supabase auth; phone numbers are unique via the
profiles table in `supabase/schema.sql`. Run that file once in the
Supabase dashboard (SQL Editor → paste → Run) to enable it. For extra
abuse protection, enable CAPTCHA under Authentication → Attack Protection
(Cloudflare Turnstile, free).

When support tickets are needed, add a `tickets` table in the same
Supabase project with row-level security so users only read their own
rows, e.g.:

```sql
create table tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null default auth.uid(),
  subject text not null,
  body text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);
alter table tickets enable row level security;
create policy "own tickets" on tickets
  for all using (auth.uid() = user_id);
```

## Contact & email delivery

The contact form (`/contact`) posts to `app/api/contact/route.ts`, a
Vercel serverless function that verifies Turnstile, rate-limits, and
sends via the Resend HTTP API (`lib/email-server.ts`). It routes by
inquiry type:
- Chroma Beta Access -> demo-inquiries@nimalthas.com
- Business Inquiry -> billing@nimalthas.com
- everything else -> support@nimalthas.com

Server-side env (never `NEXT_PUBLIC`): `RESEND_API_KEY`. Public:
`NEXT_PUBLIC_TURNSTILE_SITE_KEY`; secret: `TURNSTILE_SECRET_KEY`. Without
the Resend key the form returns a clear "not connected" error instead of
pretending to send.

Blogs and news are fully open: no email, login, or subscription needed
to read them. Accounts exist only for support and demo/beta access.

## Deploy

Push to a Git repo and import into Vercel — no configuration needed.
