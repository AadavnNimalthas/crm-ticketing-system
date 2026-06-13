"use client";

import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

/* Support ticket data layer. Tickets and their messages live in the
   database (supabase/support-schema.sql), RLS-isolated per user. */

export type TicketStatus =
  | "open"
  | "in_progress"
  | "awaiting_reply"
  | "resolved"
  | "closed";

export type Ticket = {
  id: string;
  user_id: string;
  subject: string;
  product: string;
  category: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: TicketStatus;
  description: string;
  created_at: string;
  updated_at: string;
};

export type TicketMessage = {
  id: string;
  ticket_id: string;
  sender_id: string | null;
  body: string;
  is_staff: boolean;
  created_at: string;
};

export const ticketCategories = [
  "Chroma Beta",
  "Installation",
  "Bug Reports",
  "Feature Requests",
  "Editing & Export",
  "Account",
  "Billing",
  "General",
];

export const statusLabels: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  awaiting_reply: "Awaiting your reply",
  resolved: "Resolved",
  closed: "Closed",
};

type Result<T> = { data?: T; error?: string };

function mapError(message: string): string {
  if (/schema cache|does not exist/i.test(message)) {
    return "The support system is not set up yet. Run supabase/support-schema.sql.";
  }
  return message;
}

async function once<T>(
  fn: () => PromiseLike<{ data: T | null; error: { message: string } | null }>
): Promise<Result<T>> {
  try {
    const { data, error } = await fn();
    if (error) return { error: mapError(error.message) };
    return { data: data ?? undefined };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Network error." };
  }
}

export async function listMyTickets(user: User): Promise<Result<Ticket[]>> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Not connected." };
  return once<Ticket[]>(() =>
    supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
  );
}

export async function createTicket(
  user: User,
  input: { subject: string; product: string; category: string; description: string }
): Promise<Result<Ticket>> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Not connected." };

  const res = await once<Ticket>(() =>
    supabase
      .from("support_tickets")
      .insert({
        user_id: user.id,
        subject: input.subject.trim().slice(0, 160),
        product: input.product,
        category: input.category,
        description: input.description.trim().slice(0, 5000),
      })
      .select("*")
      .single()
  );
  if (res.error || !res.data) return res;

  // seed the thread with the user's opening message
  await once(() =>
    supabase.from("ticket_messages").insert({
      ticket_id: res.data!.id,
      sender_id: user.id,
      body: input.description.trim().slice(0, 5000),
      is_staff: false,
    })
  );

  // notify the support inbox (best-effort, never blocks the ticket)
  fetch("/api/support-notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ticketId: res.data.id,
      subject: res.data.subject,
      product: res.data.product,
      category: res.data.category,
      priority: res.data.priority,
      email: user.email,
    }),
  }).catch(() => {});

  return res;
}

export async function getMessages(ticketId: string): Promise<Result<TicketMessage[]>> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Not connected." };
  return once<TicketMessage[]>(() =>
    supabase
      .from("ticket_messages")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true })
  );
}

export async function addMessage(
  user: User,
  ticketId: string,
  body: string
): Promise<Result<TicketMessage>> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Not connected." };
  return once<TicketMessage>(() =>
    supabase
      .from("ticket_messages")
      .insert({
        ticket_id: ticketId,
        sender_id: user.id,
        body: body.trim().slice(0, 5000),
        is_staff: false,
      })
      .select("*")
      .single()
  );
}
