# Nimalthas Authentication & Account System

Architecture, security review, configuration, and deployment checklist.
Last updated for schema v3.

## 1. Architecture

**Stack:** Next.js (static/ISR pages) + Supabase Auth (managed) +
Postgres with row-level security. All auth runs client-side against
Supabase's API; the site itself has no auth server code to attack.

**Routes & components**
- `/account`: one route, two faces (`AccountGate`).
  Signed out → `AuthForms` (Sign In / Create Account / Forgot Password /
  password reset / MFA challenge, one unified surface).
  Signed in → `Settings` (Profile, Security, Sessions, Notifications,
  Privacy, Subscription).
- Header: `AuthControl` shows a Sign In button when signed out, an
  initials avatar with the account dropdown when signed in
  (Account, Security, Sessions, Notifications, Subscription [soon],
  Downloads [soon], Sign Out). Avatar shows a profile image when
  `avatar_url` metadata exists (upload flow is future work).
- Footer "Account" links to `/account`, which adapts to auth state,
  satisfying the signed-in/signed-out behavior with one URL.
- Shared state: `lib/useUser.ts` (session hook, initials, remember-me).

**Onboarding philosophy:** signup collects full name, email, country,
password. Phone is optional. Nothing else. Under a minute.

## 2. Security review

What's good, by design:
- **No custom auth code.** Password hashing, token issuance, refresh
  token rotation, and email verification are Supabase's responsibility
  (rotation is on by default in GoTrue).
- **No secrets in the repo or browser.** Only the publishable key is
  exposed; data access is governed by RLS. The secret key is used
  nowhere.
- **RLS on everything.** Users can select/update only their own profile
  row, and column grants prevent self-service `plan_type` upgrades.
- **Account deletion** is a `security definer` function that can only
  delete `auth.uid()`, i.e. the caller.
- **Password policy** enforced client-side at 10+ chars with a strength
  meter; set the same minimum server-side (see §3).
- **MFA**: TOTP (authenticator apps) via Supabase MFA. Sign-in steps up
  to AAL2 when a verified factor exists.
- **Sessions**: sign out this device / other devices / everywhere
  (`signOut` scopes), which covers "logout everywhere".

Accepted tradeoffs / known limitations (re-evaluate over time):
- **Passkeys (WebAuthn)**: not yet available in Supabase's client SDK.
  Documented in the UI as planned. When Supabase ships it, slot it into
  the Security section next to TOTP.
- **TOTP recovery codes**: not natively supported by Supabase. The UI
  tells users to keep their authenticator backed up. Future: a
  server-side recovery flow once we run server code.
- **Per-device session list**: requires the admin API (service key,
  server-side). The Sessions section shows the current device and the
  global/others sign-out actions, and says exactly that.
- **Phone uniqueness** dedupes exact normalized E.164 strings. Spoofed
  emails/VOIP numbers are not "identity verification"; for stronger
  abuse resistance enable CAPTCHA (§3).
- **`phone_in_use` RPC** allows checking whether a number is registered
  (standard enumeration tradeoff for a friendly error; the unique index
  is the hard guarantee).

## 3. Supabase dashboard configuration (do these)

1. **Auth → Providers → Email**: enabled, "Confirm email" ON.
2. **Auth → URL Configuration**: Site URL = production URL; Redirect
   URLs include `https://<prod>/**` and `http://localhost:3000/**`.
3. **Auth → Policies/Passwords**: set minimum password length to 10 to
   match the client.
4. **Auth → Attack Protection**: enable CAPTCHA, provider Cloudflare
   Turnstile. The site already renders the Turnstile widget and passes
   the token on signup/signin/reset (and the contact form verifies it
   server-side) whenever `NEXT_PUBLIC_TURNSTILE_SITE_KEY` /
   `TURNSTILE_SECRET_KEY` are set. Get both keys free at
   dash.cloudflare.com -> Turnstile, add them to env, and turn the
   dashboard toggle on. Supabase also rate limits out of the box.
5. **Auth → Emails**: paste the branded templates from
   `supabase/email-templates/` (confirm-signup, reset-password) with
   subjects "Confirm your Nimalthas account" / "Reset your Nimalthas
   password". The confirm email doubles as the welcome email until
   custom SMTP exists.
6. **SQL Editor**: run `supabase/schema.sql` (v3; resets profile rows,
   see file header).
7. **Later, with a domain**: custom SMTP via Resend so the sender reads
   "Nimalthas Authentication <auth@domain>"; then add security-alert
   and MFA-recovery templates. The default Supabase sender is rate
   limited (~2 emails/hour) and fine only for low-volume beta.

## 4. Database (schema v4)

The database is the single source of truth for profile + settings data
(`lib/profile.ts` loads/saves it; auth metadata caches only
display_name + avatar_url for the header avatar).

`public.profiles` (RLS on, PK = auth.users.id, FK cascade): email,
first_name, last_name, display_name, phone_number (nullable, unique
when present), country, avatar_url, bio, plan_type ('community' |
'plus' | 'studio_pro', default community, server-controlled via column
grants), created_at, updated_at (trigger).

`public.user_settings` (RLS on, PK = user_id, FK cascade):
notifications (jsonb), created_at, updated_at. One row per user.

Both tables: RLS select/update/insert restricted to the owning user.
`handle_new_user` auto-provisions a profile + settings row on signup
(and a backfill covers pre-existing users). Deleting the account
cascades to both tables. Never stored: passwords, password hints,
billing data. Functions: `handle_new_user`, `touch_updated_at`,
`phone_in_use`, `delete_own_account`.

Subscriptions later: add a `subscriptions` table keyed by user id with
provider customer ids; `plan_type` stays the single source the apps
read. No payment processing exists today on purpose.

## 5. Production deployment checklist

- [ ] `schema.sql` v4 run in Supabase (creates profiles + user_settings)
- [ ] Site URL + redirect allowlist set to production domain
- [ ] Email templates pasted (confirm + reset)
- [ ] Minimum password length set to 10 in dashboard
- [ ] CAPTCHA enabled (Turnstile)
- [ ] Env vars on the host (Vercel): `NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `RESEND_API_KEY` (secret),
      `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (secret)
- [ ] Email forwarding live for support@ / billing@ / demo-inquiries@
- [ ] End-to-end test on production: signup → confirm email → sign in →
      edit profile → enable MFA → sign out everywhere → forgot password
      → reset → delete test account
- [ ] When domain exists: Resend SMTP, sender "Nimalthas Authentication"
- [ ] Before real users: revisit passkeys + recovery codes support in
      Supabase changelog
