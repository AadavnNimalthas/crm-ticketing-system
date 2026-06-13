"use client";

import { useState } from "react";
import Turnstile from "./auth/Turnstile";

const inquiryTypes = [
  "Chroma Beta Access",
  "General Contact",
  "Business Inquiry",
  "Support",
  "Press / Blog",
  "Other",
];

export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);

  if (sent) {
    return (
      <div className="panel frame-corners" style={{ padding: "3rem" }}>
        <p className="label" style={{ color: "var(--green)", marginBottom: "1rem" }}>
          <span className="dot dot--green" style={{ marginRight: "0.6rem" }} />
          Inquiry received
        </p>
        <h2 className="t-h3" style={{ marginBottom: "0.8rem" }}>
          Thank you.
        </h2>
        <p className="measure">
          Your message has reached the right inbox. We read every inquiry and
          respond to beta requests as capacity opens.
        </p>
      </div>
    );
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          type: form.get("type"),
          message: form.get("message"),
          captchaToken: token,
        }),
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
    <form
      className="panel panel--graphite"
      style={{ display: "flex", flexDirection: "column", gap: "1.6rem", padding: "clamp(1.75rem, 4vw, 3rem)" }}
      onSubmit={onSubmit}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1.6rem",
        }}
      >
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" type="text" required placeholder="Your name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required placeholder="you@studio.com" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="type">Inquiry type</label>
        <select id="type" name="type" defaultValue={inquiryTypes[0]}>
          {inquiryTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          name="message"
          required
          placeholder="Tell us about your work and what you're looking for."
        />
      </div>

      <Turnstile onToken={setToken} resetKey={resetKey} />

      {error && (
        <p className="mono" role="alert" style={{ fontSize: "0.72rem", color: "var(--red)" }}>
          {error}
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <span className="mono label--dim">RESPONSES TYPICALLY WITHIN A FEW DAYS</span>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Sending…" : "Send Inquiry"} <span className="arrow">→</span>
        </button>
      </div>
    </form>
  );
}
