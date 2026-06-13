"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { setRememberMe } from "@/lib/useUser";
import { countries, getCountry } from "@/lib/countries";
import { formatLocalPhone, getPhoneExample } from "@/lib/phone-formats";
import Turnstile from "./Turnstile";

type Mode = "signin" | "signup" | "forgot" | "reset" | "mfa";

/* The unified authentication surface: Sign In, Create Account, and
   Forgot Password in one place, plus the password-recovery and MFA
   challenge steps. Settings live in Settings.tsx; this component only
   handles getting people in. */

function normalizePhone(raw: string, dial: string): string | null {
  let cleaned = raw.replace(/[\s().-]/g, "");
  if (cleaned.startsWith("+")) {
    return /^\+\d{7,15}$/.test(cleaned) ? cleaned : null;
  }
  cleaned = cleaned.replace(/^0+/, "");
  if (!/^\d{4,12}$/.test(cleaned)) return null;
  const full = `+${dial}${cleaned}`;
  return /^\+\d{7,15}$/.test(full) ? full : null;
}

export function passwordScore(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 10) score++;
  if (pw.length >= 14) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  score = Math.min(4, score);
  const label =
    pw.length === 0 ? "" : ["Too short", "Weak", "Fair", "Good", "Strong"][score];
  return { score, label };
}

export function StrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordScore(password);
  const colors = ["var(--red)", "var(--red)", "var(--luma)", "var(--accent)", "var(--green)"];
  return (
    <div aria-live="polite">
      <div className="strength">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="strength-seg"
            style={{
              background:
                password && i < score ? colors[score] : "var(--charcoal)",
            }}
          />
        ))}
      </div>
      {label && (
        <span className="mono label--dim" style={{ fontSize: "0.6rem" }}>
          PASSWORD STRENGTH: {label.toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  value,
  onChange,
  withMeter = false,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (v: string) => void;
  withMeter?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div style={{ position: "relative" }}>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={10}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="At least 10 characters"
          style={{ width: "100%", paddingRight: "4.5rem" }}
        />
        <button
          type="button"
          className="pw-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? "HIDE" : "SHOW"}
        </button>
      </div>
      {withMeter && <StrengthMeter password={value} />}
    </div>
  );
}

export default function AuthForms({ initialMode = "signin" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [phoneDisplay, setPhoneDisplay] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);

  const selectedCountry = getCountry(countryCode);

  // arriving from a password-reset email switches into reset mode
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setNotice("Set a new password for your account.");
      }
    });
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : "");
    const errDesc = params.get("error_description");
    if (errDesc) {
      setError(errDesc.replace(/\+/g, " "));
      window.history.replaceState(null, "", window.location.pathname);
    }
    if (hash.includes("type=recovery")) setMode("reset");
    return () => sub.subscription.unsubscribe();
  }, []);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setNotice(null);
    setPassword("");
  };

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      setNotice(null);
      const supabase = getSupabase();
      if (!supabase) {
        setError("The account service is not connected yet. Check back soon.");
        return;
      }
      const form = new FormData(e.currentTarget);
      const email = String(form.get("email") ?? "").trim();
      setBusy(true);
      try {
        /* ---------- forgot password ---------- */
        if (mode === "forgot") {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/account`,
            captchaToken: captchaToken || undefined,
          });
          if (error) throw error;
          setNotice(
            "If an account exists for that email, a reset link is on its way. The link expires after a short time."
          );
          return;
        }

        /* ---------- set new password (from reset link) ---------- */
        if (mode === "reset") {
          if (password.length < 10)
            throw new Error("Use at least 10 characters for your password.");
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;
          setNotice("Password updated. You are signed in.");
          window.history.replaceState(null, "", window.location.pathname);
          return;
        }

        /* ---------- MFA challenge ---------- */
        if (mode === "mfa") {
          const code = String(form.get("code") ?? "").trim();
          if (!mfaFactorId) throw new Error("No authenticator found. Sign in again.");
          const { error } = await supabase.auth.mfa.challengeAndVerify({
            factorId: mfaFactorId,
            code,
          });
          if (error) throw error;
          return; // session upgrades; useUser flips the page to settings
        }

        if (password.length < 10) {
          throw new Error("Use at least 10 characters for your password.");
        }

        /* ---------- create account ---------- */
        if (mode === "signup") {
          const fullName = String(form.get("fullName") ?? "").trim().replace(/\s+/g, " ");
          if (!fullName || !fullName.includes(" ")) {
            throw new Error("Please enter your full name (first and last).");
          }
          const firstName = fullName.split(" ")[0];
          const lastName = fullName.split(" ").slice(1).join(" ");
          const country = getCountry(countryCode);
          if (!country) throw new Error("Please select your country.");

          let phone: string | null = null;
          const phoneRaw = phoneDisplay.trim();
          if (phoneRaw) {
            phone = normalizePhone(phoneRaw, country.dial);
            if (!phone) {
              throw new Error(
                "Enter a valid local phone number, or leave the phone field empty."
              );
            }
            const { data: taken, error: rpcError } = await supabase.rpc(
              "phone_in_use",
              { p: phone }
            );
            if (!rpcError && taken === true) {
              throw new Error(
                "That phone number is already linked to an account. Each number can only be used once."
              );
            }
          }

          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/account`,
              captchaToken: captchaToken || undefined,
              data: {
                full_name: fullName,
                display_name: fullName,
                first_name: firstName,
                last_name: lastName,
                country: country.code,
                country_name: country.name,
                ...(phone ? { phone } : {}),
              },
            },
          });
          if (error) {
            if (/database error/i.test(error.message)) {
              throw new Error(
                "That phone number or email is already linked to an account."
              );
            }
            throw error;
          }
          setNotice(
            "Account created. Check your inbox to confirm your email, then sign in."
          );
          return;
        }

        /* ---------- sign in ---------- */
        setRememberMe(form.get("remember") === "on");
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: { captchaToken: captchaToken || undefined },
        });
        if (error) throw error;

        // step up to MFA when the account has an authenticator enrolled
        const { data: aal } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal?.nextLevel === "aal2" && aal.nextLevel !== aal.currentLevel) {
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const totp = factors?.totp?.[0];
          if (totp) {
            setMfaFactorId(totp.id);
            setMode("mfa");
            setNotice("Enter the 6-digit code from your authenticator app.");
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setBusy(false);
        setCaptchaReset((k) => k + 1);
        setCaptchaToken("");
      }
    },
    [mode, password, countryCode, phoneDisplay, mfaFactorId, captchaToken]
  );

  return (
    <form
      onSubmit={onSubmit}
      className="panel panel--graphite"
      style={{ display: "flex", flexDirection: "column", gap: "1.6rem", padding: "clamp(1.75rem, 4vw, 3rem)" }}
    >
      {(mode === "signin" || mode === "signup") && (
        <div style={{ display: "flex", gap: "0.6rem" }}>
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className="tag"
              aria-pressed={mode === m}
              style={{
                cursor: "pointer",
                background: mode === m ? "var(--accent)" : "transparent",
                color: mode === m ? "var(--obsidian)" : "var(--mist)",
                borderColor: mode === m ? "var(--accent)" : "var(--charcoal)",
                transition: "all 0.3s cubic-bezier(0.22,1,0.36,1)",
              }}
            >
              {m === "signin" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>
      )}

      {(mode === "forgot" || mode === "reset" || mode === "mfa") && (
        <p className="label label--accent">
          {mode === "forgot"
            ? "Reset your password"
            : mode === "reset"
              ? "Set a new password"
              : "Two-factor verification"}
        </p>
      )}

      {!isSupabaseConfigured && (
        <p className="mono" style={{ fontSize: "0.66rem", letterSpacing: "0.14em", color: "var(--red)" }}>
          ACCOUNT SERVICE NOT CONNECTED
        </p>
      )}

      {/* ---------- signup-only fields ---------- */}
      {mode === "signup" && (
        <>
          <div className="field">
            <label htmlFor="auth-name">Full name</label>
            <input
              id="auth-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              placeholder="First and last name"
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "1.6rem",
            }}
          >
            <div className="field">
              <label htmlFor="auth-country">Country</label>
              <select
                id="auth-country"
                name="country"
                required
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  setPhoneDisplay((v) => formatLocalPhone(v, e.target.value));
                }}
              >
                <option value="" disabled>
                  Select your country
                </option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} (+{c.dial})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="auth-phone">
                Phone (optional){selectedCountry ? ` · +${selectedCountry.dial}` : ""}
              </label>
              <input
                id="auth-phone"
                name="phone"
                type="tel"
                autoComplete="tel-national"
                value={phoneDisplay}
                onChange={(e) =>
                  setPhoneDisplay(formatLocalPhone(e.target.value, countryCode))
                }
                placeholder={countryCode ? getPhoneExample(countryCode) : "Local number"}
              />
            </div>
          </div>
        </>
      )}

      {/* ---------- email ---------- */}
      {mode !== "reset" && mode !== "mfa" && (
        <div className="field">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@studio.com"
          />
        </div>
      )}

      {/* ---------- password ---------- */}
      {(mode === "signin" || mode === "signup" || mode === "reset") && (
        <PasswordField
          id="auth-password"
          name="password"
          label={mode === "reset" ? "New password" : "Password"}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          value={password}
          onChange={setPassword}
          withMeter={mode !== "signin"}
        />
      )}

      {/* ---------- MFA code ---------- */}
      {mode === "mfa" && (
        <div className="field">
          <label htmlFor="auth-code">Authenticator code</label>
          <input
            id="auth-code"
            name="code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            placeholder="123456"
            autoComplete="one-time-code"
          />
        </div>
      )}

      {/* ---------- signin extras ---------- */}
      {mode === "signin" && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <label className="mono label--dim" style={{ fontSize: "0.66rem", letterSpacing: "0.14em", display: "flex", gap: "0.6rem", alignItems: "center", cursor: "pointer" }}>
            <input type="checkbox" name="remember" defaultChecked style={{ accentColor: "var(--accent)" }} />
            REMEMBER ME
          </label>
          <button
            type="button"
            className="tlink"
            style={{ background: "none", border: 0, cursor: "pointer" }}
            onClick={() => switchMode("forgot")}
          >
            Forgot password?
          </button>
        </div>
      )}

      {mode !== "mfa" && (
        <Turnstile onToken={setCaptchaToken} resetKey={captchaReset} />
      )}

      {error && (
        <p className="mono" role="alert" style={{ fontSize: "0.72rem", color: "var(--red)" }}>
          {error}
        </p>
      )}
      {notice && (
        <p className="mono" style={{ fontSize: "0.72rem", color: "var(--green)" }}>
          {notice}
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        {mode === "forgot" || mode === "mfa" ? (
          <button
            type="button"
            className="tlink"
            style={{ background: "none", border: 0, cursor: "pointer" }}
            onClick={() => switchMode("signin")}
          >
            ← Back to sign in
          </button>
        ) : (
          <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
            YOUR CREATIVE FILES NEVER TOUCH YOUR ACCOUNT
          </span>
        )}
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy
            ? "Working…"
            : mode === "signin"
              ? "Sign In"
              : mode === "signup"
                ? "Create Account"
                : mode === "forgot"
                  ? "Send Reset Link"
                  : mode === "reset"
                    ? "Update Password"
                    : "Verify"}{" "}
          <span className="arrow">→</span>
        </button>
      </div>
    </form>
  );
}
