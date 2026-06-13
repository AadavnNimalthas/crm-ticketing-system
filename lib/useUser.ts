"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

/* Shared auth state for header, footer, and settings.

   "Remember me": Supabase persists sessions by default. When the user
   unchecks Remember Me at sign-in we record that choice; on the next
   fresh browser session (sessionStorage gone) the session is ended. */

const REMEMBER_KEY = "nim-remember";
const ALIVE_KEY = "nim-session-alive";

export function setRememberMe(remember: boolean) {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
    sessionStorage.setItem(ALIVE_KEY, "1");
  } catch {}
}

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }

    // honor "don't remember me" across browser restarts
    try {
      const remember = localStorage.getItem(REMEMBER_KEY);
      const alive = sessionStorage.getItem(ALIVE_KEY);
      if (remember === "0" && !alive) {
        supabase.auth.signOut();
      }
      sessionStorage.setItem(ALIVE_KEY, "1");
    } catch {}

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { user, loading };
}

/* Initials from a full name: first letter of first word + first letter
   of last word. "John Michael Doe" -> JD. */
export function initialsFor(user: User | null): string {
  const meta = (user?.user_metadata ?? {}) as Record<string, string>;
  const name =
    meta.full_name ??
    [meta.first_name, meta.last_name].filter(Boolean).join(" ");
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return (user?.email?.[0] ?? "?").toUpperCase();
  const first = words[0][0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] ?? "" : "";
  return (first + last).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 2);
}

export function displayName(user: User | null): string {
  const meta = (user?.user_metadata ?? {}) as Record<string, string>;
  return (
    meta.full_name ??
    [meta.first_name, meta.last_name].filter(Boolean).join(" ") ??
    user?.email ??
    ""
  );
}
