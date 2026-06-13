"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { displayName, initialsFor, useUser } from "@/lib/useUser";

/* Header auth widget: a Sign In link when signed out, a profile circle
   with the account dropdown when signed in. Future: when a profile
   image exists in metadata (avatar_url), it replaces the initials. */

const menuItems = [
  { label: "Account", section: "profile" },
  { label: "Security", section: "security" },
  { label: "Sessions", section: "sessions" },
  { label: "Notifications", section: "notifications" },
  { label: "Subscription", section: "subscription", future: true },
  { label: "Downloads", section: "downloads", future: true },
];

export default function AuthControl() {
  const { user, loading } = useUser();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const signOut = useCallback(async () => {
    setOpen(false);
    await getSupabase()?.auth.signOut();
    router.push("/");
  }, [router]);

  if (loading) return <span style={{ width: 38 }} aria-hidden="true" />;

  if (!user) {
    return (
      <Link href="/account" className="hdr-signin">
        Sign In
      </Link>
    );
  }

  const meta = (user.user_metadata ?? {}) as Record<string, string>;

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        className="avatar"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${displayName(user)}`}
      >
        {meta.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={meta.avatar_url} alt="" />
        ) : (
          initialsFor(user)
        )}
      </button>

      {open && (
        <div className="auth-menu" role="menu">
          <div className="auth-menu-head">
            <span className="avatar avatar--sm" aria-hidden="true">
              {initialsFor(user)}
            </span>
            <div>
              <div style={{ color: "var(--porcelain)", fontSize: "0.86rem" }}>
                {displayName(user)}
              </div>
              <div className="mono label--dim" style={{ fontSize: "0.62rem" }}>
                {user.email}
              </div>
            </div>
          </div>
          {menuItems.map((item) => (
            <Link
              key={item.section}
              href={`/account?section=${item.section}`}
              role="menuitem"
              className="auth-menu-item"
              onClick={() => setOpen(false)}
            >
              {item.label}
              {item.future && <span className="mono label--dim">SOON</span>}
            </Link>
          ))}
          <button className="auth-menu-item auth-menu-item--danger" role="menuitem" onClick={signOut}>
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
