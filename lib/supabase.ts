import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* Nimalthas account system, backed by Supabase (managed auth + Postgres).
   We deliberately do not roll our own auth: password hashing, session
   tokens, email verification, and breach handling stay Supabase's job.

   Setup (one time):
   1. Create a free project at supabase.com
   2. Auth → Providers → enable Email (confirm email: on)
   3. Copy the Project URL + publishable key into .env.local:
        NEXT_PUBLIC_SUPABASE_URL=...
        NEXT_PUBLIC_SUPABASE_ANON_KEY=...   (sb_publishable_...)
   "Publishable" is Supabase's new name for the anon key. It is safe to
   expose in the browser; row-level security governs all data access.
   Never put the secret key (sb_secret_...) anywhere in this repo. */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(url!, anonKey!);
  }
  return client;
}
