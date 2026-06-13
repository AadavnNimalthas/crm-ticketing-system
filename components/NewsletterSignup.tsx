"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Turnstile from "./auth/Turnstile";

/* Optional opt-in to the weekly blog email. The blog is free to read;
   this just lets people receive it. Double opt-in via /api/newsletter. */

const statusText: Record<string, { kind: "ok" | "err"; text: string }> = {
  confirmed: { kind: "ok", text: "You're subscribed. The next blog will land in your inbox on Friday." },
  unsubscribed: { kind: "ok", text: "You've been unsubscribed. No more blog emails." },
  invalid: { kind: "err", text: "That confirmation link is invalid or has expired." },
  error: { kind: "err", text: "Something went wrong. Please try again." },
};

export default function NewsletterSignup() {
  const params = useSearchParams();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const s = params.get("subscribe");
    if (s && statusText[s]) setBanner(statusText[s]);
  }, [params]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, captchaToken: token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setResetKey((k) => k + 1);
      setToken("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel panel--graphite" style={{ marginTop: "4rem", padding: "clamp(2rem, 4vw, 3rem)" }}>
      {banner && (
        <p className="mono" style={{ fontSize: "0.72rem", color: banner.kind === "ok" ? "var(--green)" : "var(--red)", marginBottom: "1.5rem" }}>
          {banner.text}
        </p>
      )}
      {sent ? (
        <p className="label" style={{ color: "var(--green)" }}>
          <span className="dot dot--green" style={{ marginRight: "0.6rem" }} />
          Almost there. Check your inbox to confirm your subscription.
        </p>
      ) : (
        <form onSubmit={submit} style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="field" style={{ flex: "1 1 280px" }}>
            <label htmlFor="newsletter-email">Get the blog every Friday (optional)</label>
            <input id="newsletter-email" name="email" type="email" required placeholder="you@studio.com" />
            <span className="mono label--dim" style={{ fontSize: "0.6rem" }}>
              THE BLOG IS FREE TO READ HERE · THIS JUST SENDS IT TO YOUR INBOX
            </span>
          </div>
          <Turnstile onToken={setToken} resetKey={resetKey} />
          {error && <span className="mono" role="alert" style={{ fontSize: "0.66rem", color: "var(--red)", flexBasis: "100%" }}>{error}</span>}
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Working…" : "Subscribe"} <span className="arrow">→</span>
          </button>
        </form>
      )}
    </div>
  );
}
