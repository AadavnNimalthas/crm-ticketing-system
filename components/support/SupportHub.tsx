"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useUser } from "@/lib/useUser";
import { faqs, faqCategories } from "@/lib/faq";
import {
  addMessage,
  createTicket,
  getMessages,
  listMyTickets,
  statusLabels,
  ticketCategories,
  type Ticket,
  type TicketMessage,
} from "@/lib/support";

/* Phase 1 support experience: searchable FAQ for self-service, then
   account-tied tickets for anything the FAQ doesn't resolve. */

export default function SupportHub() {
  const { user, loading } = useUser();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      const inCat = cat === "All" || f.category === cat;
      const inText = !q || (f.question + " " + f.answer).toLowerCase().includes(q);
      return inCat && inText;
    });
  }, [query, cat]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4rem" }}>
      {/* ---------- self-service FAQ ---------- */}
      <div>
        <p className="label label--accent" style={{ marginBottom: "1.5rem" }}>
          Self-service · Answers first
        </p>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help: exports, RAW, beta access, two-factor…"
          aria-label="Search the knowledge base"
          style={{
            width: "100%",
            background: "var(--graphite)",
            border: "1px solid var(--charcoal)",
            color: "var(--porcelain)",
            fontSize: "1.05rem",
            padding: "1.1rem 1.3rem",
            marginBottom: "1.25rem",
          }}
        />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "2rem" }}>
          {faqCategories.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className="tag"
              aria-pressed={cat === c}
              style={{
                cursor: "pointer",
                background: cat === c ? "var(--accent)" : "transparent",
                color: cat === c ? "var(--obsidian)" : "var(--mist)",
                borderColor: cat === c ? "var(--accent)" : "var(--charcoal)",
              }}
            >
              {c}
            </button>
          ))}
        </div>

        <div aria-live="polite">
          {results.length === 0 ? (
            <p className="mono label--dim" style={{ padding: "1.5rem 0" }}>
              NO MATCHES. TRY ANOTHER TERM, OR OPEN A TICKET BELOW.
            </p>
          ) : (
            results.map((f) => (
              <details key={f.question} className="faq-row">
                <summary>
                  <span>{f.question}</span>
                  <span className="faq-plus" aria-hidden="true" />
                </summary>
                <p>{f.answer}</p>
              </details>
            ))
          )}
        </div>
      </div>

      {/* ---------- tickets ---------- */}
      <div>
        <p className="label label--accent" style={{ marginBottom: "1.5rem" }}>
          Still stuck? · Open a ticket
        </p>
        {loading ? (
          <div className="panel panel--graphite"><p className="mono label--dim">CHECKING SESSION…</p></div>
        ) : user ? (
          <TicketArea />
        ) : (
          <div
            className="panel panel--graphite frame-corners"
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.5rem" }}
          >
            <p className="measure" style={{ fontSize: "0.95rem" }}>
              Sign in to open a ticket. Your account keeps your support
              history, beta status, and replies in one place.
            </p>
            <Link href="/account" className="btn btn--primary">
              Sign In to Continue <span className="arrow">→</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function TicketArea() {
  const { user } = useUser();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Ticket | null>(null);
  const [composing, setComposing] = useState(false);

  const load = useMemo(
    () => async () => {
      if (!user) return;
      setLoading(true);
      const res = await listMyTickets(user);
      setError(res.error ?? null);
      setTickets(res.data ?? []);
      setLoading(false);
    },
    [user]
  );

  useEffect(() => {
    load();
  }, [load]);

  if (!user) return null;
  if (open) return <TicketThread ticket={open} onBack={() => { setOpen(null); load(); }} />;
  if (composing)
    return <NewTicket onDone={() => { setComposing(false); load(); }} onCancel={() => setComposing(false)} />;

  return (
    <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <span className="mono label--dim">YOUR TICKETS</span>
        <button className="btn btn--primary" onClick={() => setComposing(true)}>
          New Ticket <span className="arrow">→</span>
        </button>
      </div>

      {error && (
        <div className="panel" style={{ borderColor: "rgba(216,90,74,0.35)" }}>
          <p className="mono" style={{ fontSize: "0.7rem", color: "var(--red)", marginBottom: "0.8rem" }}>{error}</p>
          <button className="btn btn--ghost" onClick={load}>Retry</button>
        </div>
      )}

      {loading ? (
        <p className="mono label--dim">LOADING YOUR TICKETS…</p>
      ) : tickets.length === 0 && !error ? (
        <p className="mono label--dim">NO TICKETS YET. OPEN ONE ABOVE WHEN YOU NEED US.</p>
      ) : (
        tickets.map((t) => (
          <button key={t.id} className="ticket-row" onClick={() => setOpen(t)}>
            <div>
              <span className="ticket-subject">{t.subject}</span>
              <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
                {t.product} · {t.category} · {new Date(t.created_at).toLocaleDateString()}
              </span>
            </div>
            <span className={`tag ${t.status === "resolved" || t.status === "closed" ? "tag--green" : "tag--accent"}`} style={{ fontSize: "0.56rem", whiteSpace: "nowrap" }}>
              {statusLabels[t.status]}
            </span>
          </button>
        ))
      )}
    </div>
  );
}

function NewTicket({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subjectText, setSubjectText] = useState("");

  // automatic deflection: surface matching answers before they submit
  const suggestions = useMemo(() => {
    const q = subjectText.trim().toLowerCase();
    if (q.length < 4) return [];
    return faqs
      .filter((f) => {
        const words = q.split(/\s+/).filter((w) => w.length > 3);
        const hay = (f.question + " " + f.answer).toLowerCase();
        return words.some((w) => hay.includes(w));
      })
      .slice(0, 3);
  }, [subjectText]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    const f = new FormData(e.currentTarget);
    const subject = String(f.get("subject") ?? "").trim();
    const description = String(f.get("description") ?? "").trim();
    if (!subject || !description) {
      setError("Add a subject and a description.");
      return;
    }
    setBusy(true);
    const res = await createTicket(user, {
      subject,
      product: String(f.get("product") ?? "Chroma"),
      category: String(f.get("category") ?? "General"),
      description,
    });
    setBusy(false);
    if (res.error) return setError(res.error);
    onDone();
  };

  return (
    <form className="panel panel--graphite" onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="mono label--dim">NEW TICKET</span>
        <button type="button" className="tlink" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={onCancel}>
          ← Back
        </button>
      </div>
      <div className="field">
        <label htmlFor="t-subject">Subject</label>
        <input
          id="t-subject"
          name="subject"
          required
          placeholder="Short summary of the issue"
          maxLength={160}
          value={subjectText}
          onChange={(e) => setSubjectText(e.target.value)}
        />
      </div>

      {suggestions.length > 0 && (
        <div className="panel" style={{ background: "rgba(200,224,78,0.04)", borderColor: "rgba(200,224,78,0.3)" }}>
          <p className="mono label--accent" style={{ fontSize: "0.62rem", marginBottom: "0.9rem" }}>
            THESE ANSWERS MIGHT SOLVE IT FASTER
          </p>
          {suggestions.map((s) => (
            <details key={s.question} className="faq-row" style={{ borderBottom: "none" }}>
              <summary style={{ padding: "0.6rem 0", fontSize: "0.92rem" }}>
                <span>{s.question}</span>
                <span className="faq-plus" aria-hidden="true" />
              </summary>
              <p style={{ padding: "0 0 0.8rem", fontSize: "0.9rem" }}>{s.answer}</p>
            </details>
          ))}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1.4rem" }}>
        <div className="field">
          <label htmlFor="t-product">Product</label>
          <select id="t-product" name="product" defaultValue="Chroma">
            <option>Chroma</option>
            <option>Account</option>
            <option>Other</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="t-category">Category</label>
          <select id="t-category" name="category" defaultValue="General">
            {ticketCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="t-desc">Description</label>
        <textarea id="t-desc" name="description" required placeholder="What happened, what you expected, your OS, and the file type if relevant." style={{ minHeight: "8rem" }} />
      </div>
      {error && <p className="mono" role="alert" style={{ fontSize: "0.72rem", color: "var(--red)" }}>{error}</p>}
      <button type="submit" className="btn btn--primary" style={{ alignSelf: "flex-start" }} disabled={busy}>
        {busy ? "Submitting…" : "Submit Ticket"} <span className="arrow">→</span>
      </button>
    </form>
  );
}

function TicketThread({ ticket, onBack }: { ticket: Ticket; onBack: () => void }) {
  const { user } = useUser();
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useMemo(
    () => async () => {
      setLoading(true);
      const res = await getMessages(ticket.id);
      setError(res.error ?? null);
      setMessages(res.data ?? []);
      setLoading(false);
    },
    [ticket.id]
  );

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    if (!user || !reply.trim()) return;
    setBusy(true);
    const res = await addMessage(user, ticket.id, reply);
    setBusy(false);
    if (res.error) return setError(res.error);
    setReply("");
    load();
  };

  return (
    <div className="panel panel--graphite" style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <button type="button" className="tlink" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={onBack}>
          ← All tickets
        </button>
        <span className={`tag ${ticket.status === "resolved" || ticket.status === "closed" ? "tag--green" : "tag--accent"}`} style={{ fontSize: "0.56rem" }}>
          {statusLabels[ticket.status]}
        </span>
      </div>
      <div>
        <h3 style={{ fontSize: "1.3rem", marginBottom: "0.4rem" }}>{ticket.subject}</h3>
        <span className="mono label--dim" style={{ fontSize: "0.62rem" }}>
          {ticket.product} · {ticket.category} · OPENED {new Date(ticket.created_at).toLocaleDateString()}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
        {loading ? (
          <p className="mono label--dim">LOADING…</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`msg ${m.is_staff ? "msg--staff" : "msg--user"}`}>
              <span className="mono label--dim" style={{ fontSize: "0.56rem" }}>
                {m.is_staff ? "NIMALTHAS SUPPORT" : "YOU"} · {new Date(m.created_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </span>
              <p style={{ fontSize: "0.95rem", marginTop: "0.3rem", whiteSpace: "pre-wrap" }}>{m.body}</p>
            </div>
          ))
        )}
      </div>

      {error && <p className="mono" role="alert" style={{ fontSize: "0.72rem", color: "var(--red)" }}>{error}</p>}

      {ticket.status !== "closed" && (
        <div className="field">
          <label htmlFor="t-reply">Add a reply</label>
          <textarea id="t-reply" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Add more detail or answer a question from support." style={{ minHeight: "5rem" }} />
          <button className="btn btn--primary" style={{ alignSelf: "flex-start", marginTop: "0.5rem" }} onClick={send} disabled={busy || !reply.trim()}>
            {busy ? "Sending…" : "Send Reply"} <span className="arrow">→</span>
          </button>
        </div>
      )}
    </div>
  );
}
