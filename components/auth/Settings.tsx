"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { countries, getCountry } from "@/lib/countries";
import { formatLocalPhone } from "@/lib/phone-formats";
import {
  loadProfile,
  loadSettings,
  saveProfile,
  saveSettings,
  defaultNotifications,
  type NotificationPrefs,
  type Profile,
} from "@/lib/profile";
import { PasswordField } from "./AuthForms";

/* Account settings hub. Profile and notification data live in the
   database (lib/profile.ts) and are the source of truth: loaded on
   mount, re-loaded on refresh, persisted on save. Auth metadata holds
   only display_name + avatar_url as a header render cache.

   Platform notes (also docs/AUTH.md): per-device session listing,
   TOTP recovery codes, and passkeys need server-side support not yet
   in Supabase's client SDK; documented in-UI as planned. */

const sections = [
  "profile",
  "security",
  "sessions",
  "notifications",
  "privacy",
  "subscription",
] as const;
type Section = (typeof sections)[number];

const sectionLabels: Record<Section, string> = {
  profile: "Profile",
  security: "Security",
  sessions: "Sessions",
  notifications: "Notifications",
  privacy: "Privacy",
  subscription: "Subscription",
};

function deviceLabel(): string {
  if (typeof navigator === "undefined") return "This device";
  const ua = navigator.userAgent;
  const os = /Mac/.test(ua) ? "Mac" : /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows PC" : "Device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Browser";
  return `${os} · ${browser}`;
}

function initials(first: string, last: string, email: string): string {
  const a = first.trim()[0] ?? "";
  const b = last.trim()[0] ?? "";
  const r = (a + b).toUpperCase();
  return r || (email[0] ?? "?").toUpperCase();
}

export default function Settings({ user }: { user: User }) {
  const params = useSearchParams();
  const router = useRouter();
  const requested = params.get("section");
  const [section, setSection] = useState<Section>(
    requested && (sections as readonly string[]).includes(requested)
      ? (requested as Section)
      : "profile"
  );

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  /* ---------- loaded-from-DB state ---------- */
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prefs, setPrefs] = useState<NotificationPrefs>(defaultNotifications);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  /* ---------- profile edit fields ---------- */
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [displayNameField, setDisplayNameField] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [phoneDisplay, setPhoneDisplay] = useState("");
  const [bio, setBio] = useState("");

  /* ---------- security state ---------- */
  const [newPassword, setNewPassword] = useState("");
  const [mfaFactors, setMfaFactors] = useState<{ id: string; status: string }[]>([]);
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [enrollCode, setEnrollCode] = useState("");

  const verified = Boolean(user.email_confirmed_at);

  const flash = useCallback((kind: "ok" | "err", text: string) => {
    setMsg({ kind, text });
    setTimeout(() => setMsg(null), 6000);
  }, []);

  const applyProfile = useCallback((p: Profile) => {
    setProfile(p);
    setFirstName(p.first_name);
    setLastName(p.last_name);
    setDisplayNameField(p.display_name);
    setCountryCode(p.country);
    setPhoneDisplay(p.phone_number ?? "");
    setBio(p.bio);
  }, []);

  /* ---------- load everything on mount / user change ---------- */
  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const [p, s] = await Promise.all([loadProfile(user), loadSettings(user)]);
    if (p.data) applyProfile(p.data);
    if (s.data) setPrefs(s.data);
    const err = p.error ?? s.error ?? null;
    setLoadError(err);
    setLoading(false);
  }, [user, applyProfile]);

  useEffect(() => {
    reload();
  }, [reload]);

  const refreshFactors = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = await supabase.auth.mfa.listFactors();
    setMfaFactors((data?.totp ?? []).map((f) => ({ id: f.id, status: f.status })));
  }, []);

  useEffect(() => {
    refreshFactors();
  }, [refreshFactors]);

  /* ================= actions ================= */

  const onSaveProfile = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      return flash("err", "First and last name are required.");
    }
    setBusy(true);
    const country = getCountry(countryCode);
    const res = await saveProfile(user, {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      display_name: displayNameField.trim() || `${firstName.trim()} ${lastName.trim()}`,
      phone_number: phoneDisplay.trim() || null,
      country: country?.code ?? "",
      bio: bio.trim(),
    });
    setBusy(false);
    if (res.error) return flash("err", res.error);
    if (res.data) applyProfile(res.data);
    flash("ok", "Profile saved.");
  };

  const resendVerification = async () => {
    const supabase = getSupabase();
    if (!supabase || !user.email) return;
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: user.email,
      options: { emailRedirectTo: `${window.location.origin}/account` },
    });
    setBusy(false);
    flash(error ? "err" : "ok", error ? error.message : "Verification email sent.");
  };

  const changePassword = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    if (newPassword.length < 10) return flash("err", "Use at least 10 characters for your password.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (error) return flash("err", error.message);
    setNewPassword("");
    flash("ok", "Password updated.");
  };

  const startEnroll = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app" });
    setBusy(false);
    if (error || !data) return flash("err", error?.message ?? "Could not start enrollment.");
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };

  const confirmEnroll = async () => {
    const supabase = getSupabase();
    if (!supabase || !enroll) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code: enrollCode.trim() });
    setBusy(false);
    if (error) return flash("err", error.message);
    setEnroll(null);
    setEnrollCode("");
    await refreshFactors();
    flash("ok", "Two-factor authentication is on.");
  };

  const disableMfa = async (factorId: string) => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (error) return flash("err", error.message);
    await refreshFactors();
    flash("ok", "Two-factor authentication is off.");
  };

  const signOutScope = async (scope: "others" | "global") => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut({ scope });
    setBusy(false);
    if (error) return flash("err", error.message);
    if (scope === "others") flash("ok", "All other devices have been signed out.");
    else router.push("/");
  };

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    router.push("/");
  };

  const savePrefs = async (next: NotificationPrefs) => {
    const previous = prefs;
    setPrefs(next); // optimistic
    const res = await saveSettings(user, next);
    if (res.error) {
      setPrefs(previous); // revert
      flash("err", res.error);
    } else {
      flash("ok", "Preferences saved.");
    }
  };

  const deleteAccount = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const confirmText = window.prompt(
      "This permanently deletes your Nimalthas account, profile, and settings. Your creative files are on your device and are not affected. Type DELETE to confirm."
    );
    if (confirmText !== "DELETE") return;
    setBusy(true);
    const { error } = await supabase.rpc("delete_own_account");
    setBusy(false);
    if (error) return flash("err", error.message);
    await supabase.auth.signOut();
    router.push("/");
  };

  const verifiedFactor = mfaFactors.find((f) => f.status === "verified");
  const headerName = profile?.display_name || `${firstName} ${lastName}`.trim() || user.email;

  /* ================= render ================= */

  return (
    <div className="settings">
      <nav className="settings-nav" aria-label="Account settings sections">
        <div className="settings-id">
          <span className="avatar avatar--lg" aria-hidden="true">
            {initials(firstName, lastName, user.email ?? "?")}
          </span>
          <div>
            <div style={{ color: "var(--porcelain)" }}>{headerName}</div>
            <div className="mono label--dim" style={{ fontSize: "0.6rem" }}>{user.email}</div>
          </div>
        </div>
        {sections.map((s) => (
          <button
            key={s}
            onClick={() => setSection(s)}
            className={`settings-nav-item ${section === s ? "settings-nav-item--on" : ""}`}
            aria-current={section === s}
          >
            {sectionLabels[s]}
            {s === "subscription" && <span className="mono label--dim">SOON</span>}
          </button>
        ))}
        <button onClick={signOut} className="settings-nav-item settings-nav-item--signout">
          Sign Out
        </button>
      </nav>

      <div className="settings-body">
        {msg && (
          <p className="mono" role="status" style={{ fontSize: "0.72rem", color: msg.kind === "ok" ? "var(--green)" : "var(--red)", marginBottom: "1.5rem" }}>
            {msg.text}
          </p>
        )}
        {loadError && (
          <div className="panel" style={{ borderColor: "rgba(216,90,74,0.35)", marginBottom: "1.5rem" }}>
            <p className="mono" style={{ fontSize: "0.7rem", color: "var(--red)", marginBottom: "0.8rem" }}>
              {loadError}
            </p>
            <button className="btn btn--ghost" onClick={reload}>Retry</button>
          </div>
        )}

        {/* ---------------- PROFILE ---------------- */}
        {section === "profile" && (
          <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "1.6rem" }}>
            <p className="label label--accent">Profile</p>
            {loading ? (
              <p className="mono label--dim">LOADING YOUR PROFILE…</p>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1.6rem" }}>
                  <div className="field">
                    <label htmlFor="set-first">First name</label>
                    <input id="set-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
                  </div>
                  <div className="field">
                    <label htmlFor="set-last">Last name</label>
                    <input id="set-last" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="set-display">Display name</label>
                  <input id="set-display" value={displayNameField} onChange={(e) => setDisplayNameField(e.target.value)} placeholder="How your name appears" />
                  <span className="mono label--dim" style={{ fontSize: "0.6rem" }}>SHOWN ON YOUR AVATAR AND ACROSS NIMALTHAS</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1.6rem" }}>
                  <div className="field">
                    <label htmlFor="set-country">Country</label>
                    <select id="set-country" value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
                      <option value="">Select your country</option>
                      {countries.map((c) => (
                        <option key={c.code} value={c.code}>{c.name} (+{c.dial})</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="set-phone">Phone (optional)</label>
                    <input
                      id="set-phone"
                      type="tel"
                      value={phoneDisplay}
                      onChange={(e) => setPhoneDisplay(e.target.value.startsWith("+") ? e.target.value : formatLocalPhone(e.target.value, countryCode))}
                      placeholder="Local number"
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="set-bio">Bio (optional)</label>
                  <textarea id="set-bio" value={bio} onChange={(e) => setBio(e.target.value.slice(0, 280))} placeholder="A line about your work." style={{ minHeight: "5rem" }} />
                  <span className="mono label--dim" style={{ fontSize: "0.6rem" }}>{bio.length}/280</span>
                </div>
                <div className="field">
                  <label htmlFor="set-email">Email (not editable)</label>
                  <input id="set-email" value={user.email ?? ""} disabled style={{ opacity: 0.55 }} />
                  <span className="mono" style={{ fontSize: "0.62rem", letterSpacing: "0.12em", color: verified ? "var(--green)" : "var(--luma)" }}>
                    {verified ? "VERIFIED ✓" : "NOT VERIFIED ⚠ CHECK YOUR INBOX"}
                  </span>
                  {!verified && (
                    <button type="button" className="tlink" style={{ background: "none", border: 0, cursor: "pointer", width: "fit-content" }} onClick={resendVerification} disabled={busy}>
                      Resend verification email <span className="arrow">→</span>
                    </button>
                  )}
                </div>
                <div className="field">
                  <label>Profile picture</label>
                  <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
                    UPLOADS COMING SOON · YOUR INITIALS ({initials(firstName, lastName, user.email ?? "?")}) ARE USED FOR NOW
                  </span>
                </div>
                <button className="btn btn--primary" style={{ alignSelf: "flex-start" }} onClick={onSaveProfile} disabled={busy}>
                  {busy ? "Saving…" : "Save Profile"} <span className="arrow">→</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* ---------------- SECURITY ---------------- */}
        {section === "security" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
              <p className="label label--accent">Change password</p>
              <PasswordField id="set-newpass" name="newPassword" label="New password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} withMeter />
              <button className="btn btn--ghost" style={{ alignSelf: "flex-start" }} onClick={changePassword} disabled={busy || !newPassword}>
                Update Password
              </button>
            </div>

            <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
                <p className="label label--accent">Two-factor authentication</p>
                <span className={`tag ${verifiedFactor ? "tag--green" : ""}`} style={{ fontSize: "0.58rem" }}>
                  {verifiedFactor ? "ON · AUTHENTICATOR APP" : "OFF"}
                </span>
              </div>
              <p style={{ fontSize: "0.92rem" }}>
                Adds a 6-digit code from an authenticator app (1Password, Google Authenticator, Authy) on top of your password. Optional, recommended.
              </p>
              {!verifiedFactor && !enroll && (
                <button className="btn btn--primary" style={{ alignSelf: "flex-start" }} onClick={startEnroll} disabled={busy}>
                  Enable Two-Factor <span className="arrow">→</span>
                </button>
              )}
              {enroll && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
                  <p style={{ fontSize: "0.9rem" }}>Scan this QR code with your authenticator app, then enter the 6-digit code it shows.</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enroll.qr} alt="TOTP enrollment QR code" width={164} height={164} style={{ background: "#fff", padding: 8, width: 164 }} />
                  <p className="mono label--dim" style={{ fontSize: "0.6rem", wordBreak: "break-all" }}>MANUAL KEY: {enroll.secret}</p>
                  <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                    <input value={enrollCode} onChange={(e) => setEnrollCode(e.target.value)} inputMode="numeric" maxLength={6} placeholder="123456" style={{ width: 130, background: "var(--carbon)", border: "1px solid var(--charcoal)", color: "var(--porcelain)", padding: "0.8rem 1rem" }} />
                    <button className="btn btn--primary" onClick={confirmEnroll} disabled={busy || enrollCode.length !== 6}>Verify &amp; Enable</button>
                    <button className="btn btn--ghost" onClick={() => setEnroll(null)}>Cancel</button>
                  </div>
                </div>
              )}
              {verifiedFactor && (
                <button className="btn btn--ghost" style={{ alignSelf: "flex-start", borderColor: "rgba(216,90,74,0.4)", color: "var(--red)" }} onClick={() => disableMfa(verifiedFactor.id)} disabled={busy}>
                  Disable Two-Factor
                </button>
              )}
              <p className="mono label--dim" style={{ fontSize: "0.58rem", lineHeight: 1.8 }}>
                RECOVERY CODES AND PASSKEYS (FACE ID, TOUCH ID, SECURITY KEYS) ARE PLANNED. THEY REQUIRE SERVER-SIDE SUPPORT NOT YET AVAILABLE IN SUPABASE&apos;S CLIENT SDK. KEEP YOUR AUTHENTICATOR BACKED UP.
              </p>
            </div>
          </div>
        )}

        {/* ---------------- SESSIONS ---------------- */}
        {section === "sessions" && (
          <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
            <p className="label label--accent">Sessions</p>
            <div className="meta">
              <div><span>Current device</span><span>{deviceLabel()}</span></div>
              <div><span>Last active</span><span style={{ color: "var(--green)" }}>Just now</span></div>
              <div>
                <span>Signed in since</span>
                <span>{new Date(user.last_sign_in_at ?? user.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              </div>
            </div>
            <div className="btn-row">
              <button className="btn btn--ghost" onClick={() => signOutScope("others")} disabled={busy}>Sign Out Other Devices</button>
              <button className="btn btn--ghost" onClick={() => signOutScope("global")} disabled={busy}>Sign Out Everywhere</button>
            </div>
            <p className="mono label--dim" style={{ fontSize: "0.58rem", lineHeight: 1.8 }}>
              A PER-DEVICE LIST (IPHONE · 2 HOURS AGO, WINDOWS PC · YESTERDAY) REQUIRES SERVER-SIDE SESSION TRACKING AND IS PLANNED. SIGNING OUT OTHER DEVICES AND EVERYWHERE WORKS TODAY.
            </p>
          </div>
        )}

        {/* ---------------- NOTIFICATIONS ---------------- */}
        {section === "notifications" && (
          <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <p className="label label--accent" style={{ marginBottom: "1rem" }}>Notifications</p>
            {loading ? (
              <p className="mono label--dim">LOADING YOUR PREFERENCES…</p>
            ) : (
              ([
                ["product_updates", "Product updates", "Major Chroma and Nimalthas announcements."],
                ["release_notes", "Release notes", "Beta builds and changelogs."],
                ["security_alerts", "Security alerts", "Sign-ins and account changes. Always on."],
                ["newsletter", "Newsletter", "The weekly Friday blog, in your inbox."],
              ] as const).map(([key, title, desc]) => (
                <label key={key} className="switch-row">
                  <span>
                    <span style={{ color: "var(--porcelain)", display: "block", fontSize: "0.95rem" }}>{title}</span>
                    <span style={{ fontSize: "0.82rem" }}>{desc}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    disabled={key === "security_alerts"}
                    onChange={(e) => savePrefs({ ...prefs, [key]: e.target.checked })}
                    style={{ accentColor: "var(--accent)", width: 18, height: 18 }}
                  />
                </label>
              ))
            )}
          </div>
        )}

        {/* ---------------- PRIVACY ---------------- */}
        {section === "privacy" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="panel panel--graphite">
              <p className="label label--accent" style={{ marginBottom: "1.2rem" }}>What we store</p>
              <div className="meta">
                <div><span>Name</span><span>{[profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "Not set"}</span></div>
                <div><span>Display name</span><span>{profile?.display_name || "Not set"}</span></div>
                <div><span>Email</span><span>{profile?.email || user.email}</span></div>
                <div><span>Country</span><span>{getCountry(profile?.country ?? "")?.name || "Not set"}</span></div>
                <div><span>Phone</span><span>{profile?.phone_number || "Not provided"}</span></div>
                <div><span>Bio</span><span>{profile?.bio ? "Set" : "Not set"}</span></div>
                <div><span>Plan</span><span style={{ textTransform: "capitalize" }}>{profile?.plan_type ?? "community"}</span></div>
                <div><span>Created</span><span>{profile ? new Date(profile.created_at).toLocaleDateString() : "—"}</span></div>
                <div><span>Last updated</span><span>{profile ? new Date(profile.updated_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—"}</span></div>
              </div>
              <p className="mono label--dim" style={{ fontSize: "0.6rem", marginTop: "1.2rem", lineHeight: 1.8 }}>
                THAT IS THE COMPLETE LIST. NO PASSWORDS ARE STORED BY NIMALTHAS (SUPABASE AUTH MANAGES THEM), AND YOUR CREATIVE FILES NEVER TOUCH YOUR ACCOUNT. DATA EXPORT IS PLANNED.
              </p>
            </div>
            <div className="panel" style={{ borderColor: "rgba(216,90,74,0.35)" }}>
              <p className="label" style={{ color: "var(--red)", marginBottom: "1rem" }}>Delete account</p>
              <p style={{ fontSize: "0.92rem", marginBottom: "1.4rem" }}>
                Permanently removes your account, profile, and settings. This cannot be undone. Your images are on your device and are not affected.
              </p>
              <button className="btn btn--ghost" style={{ borderColor: "rgba(216,90,74,0.4)", color: "var(--red)" }} onClick={deleteAccount} disabled={busy}>
                Delete My Account
              </button>
            </div>
          </div>
        )}

        {/* ---------------- SUBSCRIPTION ---------------- */}
        {section === "subscription" && (
          <div className="panel panel--graphite">
            <p className="label label--accent" style={{ marginBottom: "1.2rem" }}>Subscription</p>
            <div className="meta">
              <div><span>Current plan</span><span style={{ color: "var(--accent)", textTransform: "capitalize" }}>{profile?.plan_type ?? "community"}</span></div>
              <div><span>Billing</span><span>Nothing to bill. Chroma is in beta.</span></div>
            </div>
            <p className="mono label--dim" style={{ fontSize: "0.6rem", marginTop: "1.2rem", lineHeight: 1.8 }}>
              PLUS AND STUDIO PRO PLANS ARRIVE WITH LAUNCH. PRICING TO BE ANNOUNCED.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
