import { NextResponse } from "next/server";
import { emailConfigured, emailShell, rateLimit, sendEmail } from "@/lib/email-server";

/* Notifies the support inbox when a ticket is created. Best-effort:
   the ticket already exists in the database, so a failed email never
   loses data. Body fields are short and escaped. */

const esc = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!
  );

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  if (!rateLimit(`support:${ip}`, 6, 60_000)) {
    return NextResponse.json({ error: "Rate limited." }, { status: 429 });
  }
  if (!emailConfigured) return NextResponse.json({ ok: true, skipped: true });

  let b: Record<string, string>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const html = emailShell({
    kicker: `SUPPORT TICKET · ${esc(b.priority ?? "normal").toUpperCase()}`,
    heading: "New support ticket",
    bodyHtml: `
      <strong style="color:#f4f1ea;">${esc(b.subject ?? "(no subject)")}</strong><br/>
      <span style="color:#a7adb8;">${esc(b.product ?? "")} · ${esc(b.category ?? "")}</span><br/><br/>
      From <a href="mailto:${esc(b.email ?? "")}" style="color:#c8e04e;">${esc(b.email ?? "unknown")}</a><br/>
      Ticket ${esc(b.ticketId ?? "")}`,
  });

  await sendEmail({
    to: "support@nimalthas.com",
    subject: `[Ticket] ${b.subject ?? "New ticket"}`,
    html,
    replyTo: b.email,
  });

  // automatic acknowledgement to the person who opened the ticket
  if (b.email) {
    const ack = emailShell({
      kicker: "NIMALTHAS SUPPORT · TICKET RECEIVED",
      heading: "We've got your ticket.",
      bodyHtml: `
        Thanks for reaching out. Your ticket is logged and a real person
        will follow up, usually within a few days.<br/><br/>
        <strong style="color:#f4f1ea;">${esc(b.subject ?? "")}</strong><br/>
        <span style="color:#a7adb8;">${esc(b.product ?? "")} · ${esc(b.category ?? "")}</span><br/><br/>
        You can view this ticket and reply any time from your account.`,
    });
    await sendEmail({
      to: b.email,
      from: "Nimalthas Support <support@nimalthas.com>",
      subject: `We received your ticket: ${b.subject ?? "Support request"}`,
      html: ack,
    });
  }

  return NextResponse.json({ ok: true });
}
