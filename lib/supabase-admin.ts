import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* Server-only Supabase clients for API routes.

   - anonServer: public anon key, used for the security-definer RPCs
     (subscribe/confirm/unsubscribe) that are safe for anyone to call.
   - adminServer: service-role key, used ONLY to read the confirmed
     subscriber list when sending the weekly blog. The service key must
     live in env (SUPABASE_SERVICE_ROLE_KEY), never NEXT_PUBLIC, never in
     the repo. Returns null if unset so the route can fail gracefully. */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function anonServer(): SupabaseClient | null {
  if (!url || !anon) return null;
  return createClient(url, anon, { auth: { persistSession: false } });
}

export function adminServer(): SupabaseClient | null {
  if (!url || !service) return null;
  return createClient(url, service, { auth: { persistSession: false } });
}
