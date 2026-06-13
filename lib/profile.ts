"use client";

import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

/* Profile + settings data layer. The database is the single source of
   truth; these functions load and persist it. Auth user_metadata is
   updated only as a render cache for display_name + avatar_url so the
   header avatar paints without a DB round-trip. */

export type Profile = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string;
  phone_number: string | null;
  country: string;
  avatar_url: string | null;
  bio: string;
  plan_type: "community" | "plus" | "studio_pro";
  created_at: string;
  updated_at: string;
};

export type NotificationPrefs = {
  product_updates: boolean;
  release_notes: boolean;
  security_alerts: boolean;
  newsletter: boolean;
};

export const defaultNotifications: NotificationPrefs = {
  product_updates: true,
  release_notes: true,
  security_alerts: true,
  newsletter: false,
};

export type ProfileEdit = {
  first_name: string;
  last_name: string;
  display_name: string;
  phone_number: string | null;
  country: string;
  bio: string;
};

type Result<T> = { data?: T; error?: string };

/* Small retry wrapper for transient network failures (not for logical
   errors like RLS denials, which won't improve on retry). */
async function withRetry<T>(
  fn: () => PromiseLike<{ data: T | null; error: { message: string } | null }>,
  attempts = 2
): Promise<Result<T>> {
  let lastErr = "Request failed.";
  for (let i = 0; i < attempts; i++) {
    try {
      const { data, error } = await fn();
      if (!error) return { data: data ?? undefined };
      lastErr = error.message;
      // schema-missing / permission errors won't recover on retry
      if (/schema cache|permission|policy|violates/i.test(error.message)) break;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : "Network error.";
    }
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, 400));
  }
  return { error: lastErr };
}

function notConnected(): string {
  return "The account database is not set up yet. Run supabase/schema.sql.";
}

/* Load the profile, self-healing if the row is missing (e.g. a user
   created before the trigger existed). */
export async function loadProfile(user: User): Promise<Result<Profile>> {
  const supabase = getSupabase();
  if (!supabase) return { error: notConnected() };

  const res = await withRetry<Profile>(() =>
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
  );
  if (res.error) {
    return { error: /schema cache/i.test(res.error) ? notConnected() : res.error };
  }
  if (res.data) return { data: res.data };

  // self-heal: create a row from auth metadata
  const meta = (user.user_metadata ?? {}) as Record<string, string>;
  const full = meta.display_name ?? meta.full_name ?? "";
  const seed = {
    id: user.id,
    email: user.email ?? "",
    first_name: meta.first_name ?? full.split(" ")[0] ?? "",
    last_name: meta.last_name ?? full.split(" ").slice(1).join(" ") ?? "",
    display_name: full,
    country: meta.country ?? "",
    phone_number: meta.phone || null,
  };
  const ins = await withRetry<Profile>(() =>
    supabase.from("profiles").insert(seed).select("*").single()
  );
  return ins.error ? { error: ins.error } : { data: ins.data };
}

export async function saveProfile(
  user: User,
  edit: ProfileEdit
): Promise<Result<Profile>> {
  const supabase = getSupabase();
  if (!supabase) return { error: notConnected() };

  const res = await withRetry<Profile>(() =>
    supabase.from("profiles").update(edit).eq("id", user.id).select("*").single()
  );
  if (res.error) {
    if (/duplicate|unique/i.test(res.error)) {
      return { error: "That phone number is already linked to another account." };
    }
    return { error: /schema cache/i.test(res.error) ? notConnected() : res.error };
  }

  // refresh the header render cache
  await supabase.auth.updateUser({
    data: { display_name: edit.display_name, full_name: edit.display_name },
  });
  return { data: res.data };
}

export async function loadSettings(
  user: User
): Promise<Result<NotificationPrefs>> {
  const supabase = getSupabase();
  if (!supabase) return { error: notConnected() };

  const res = await withRetry<{ notifications: NotificationPrefs }>(() =>
    supabase
      .from("user_settings")
      .select("notifications")
      .eq("user_id", user.id)
      .maybeSingle()
  );
  if (res.error) {
    return { error: /schema cache/i.test(res.error) ? notConnected() : res.error };
  }
  if (res.data?.notifications) {
    return { data: { ...defaultNotifications, ...res.data.notifications } };
  }
  // self-heal: create the settings row
  const ins = await withRetry<{ notifications: NotificationPrefs }>(() =>
    supabase
      .from("user_settings")
      .insert({ user_id: user.id })
      .select("notifications")
      .single()
  );
  return ins.error
    ? { error: ins.error }
    : { data: { ...defaultNotifications, ...(ins.data?.notifications ?? {}) } };
}

export async function saveSettings(
  user: User,
  notifications: NotificationPrefs
): Promise<Result<NotificationPrefs>> {
  const supabase = getSupabase();
  if (!supabase) return { error: notConnected() };

  const res = await withRetry<{ notifications: NotificationPrefs }>(() =>
    supabase
      .from("user_settings")
      .upsert({ user_id: user.id, notifications }, { onConflict: "user_id" })
      .select("notifications")
      .single()
  );
  return res.error
    ? { error: /schema cache/i.test(res.error) ? notConnected() : res.error }
    : { data: res.data?.notifications };
}
