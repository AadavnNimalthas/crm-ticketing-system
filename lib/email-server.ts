import "server-only";

/* Server-only email + spam-protection helpers. These run inside Vercel
   serverless functions (the /api routes), never in the browser, so the
   secret keys here are safe. Required env (set in .env.local and Vercel,
   NOT prefixed NEXT_PUBLIC):
     RESEND_API_KEY       sending key from resend.com
     TURNSTILE_SECRET_KEY Cloudflare Turnstile secret (spam wall)
   Optional:
     SUPPORT_INBOX        where contact mail lands (default support@) */

const RESEND_KEY = process.env.RESEND_API_KEY;
const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY;

export const SUPPORT_INBOX =
  process.env.SUPPORT_INBOX ?? "support@nimalthas.com";
export const FROM = "Nimalthas <no-reply@nimalthas.com>";

export const emailConfigured = Boolean(RESEND_KEY);

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  from?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!RESEND_KEY) return { ok: false, error: "Email service not configured." };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: opts.from ?? FROM,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
    }),
  });
  if (!res.ok) {
    return { ok: false, error: `Email send failed (${res.status}).` };
  }
  return { ok: true };
}

/* Verify a Cloudflare Turnstile token. When no secret is configured we
   allow the request through (so the site works before CAPTCHA is set
   up); once the secret exists, a missing/invalid token is rejected. */
export async function verifyTurnstile(
  token: string | undefined,
  ip?: string
): Promise<boolean> {
  if (!TURNSTILE_SECRET) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret: TURNSTILE_SECRET, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body }
    );
    const data = (await res.json()) as { success: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export const isEmail = (v: string) =>
  /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && v.length <= 200;

/* Best-effort in-memory rate limit. Serverless instances don't share
   memory, so this trims casual abuse only; Turnstile is the real wall. */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  const rec = hits.get(key);
  if (!rec || now > rec.reset) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  if (rec.n >= max) return false;
  rec.n += 1;
  return true;
}

/* Shared dark/lime email shell to match the site + auth emails. */
export function emailShell(opts: {
  kicker: string;
  heading: string;
  bodyHtml: string;
  cta?: { label: string; url: string };
}): string {
  const spectral = ["#e25444", "#ec9440", "#e3c44c", "#58c468", "#36c2d9", "#4f82f5", "#8f5ff5", "#d05ba6"]
    .map(
      (c) =>
        `<td style="height:2px;background-color:${c};font-size:0;line-height:0;">&nbsp;</td>`
    )
    .join("");
  const sans = "'Geist',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
  const mono = "'Geist Mono','SFMono-Regular',Menlo,Consolas,'Courier New',monospace";
  const cta = opts.cta
    ? `<tr><td style="padding-bottom:30px;"><a href="${opts.cta.url}" style="display:inline-block;background-color:#c8e04e;color:#050505;font-family:${mono};font-size:12px;letter-spacing:2px;text-decoration:none;padding:16px 28px;">${opts.cta.label} &rarr;</a></td></tr>`
    : "";
  return `<style>
  @font-face{font-family:'Geist';src:url('https://www.nimalthas.com/email/Geist.woff2') format('woff2');font-weight:400}
  @font-face{font-family:'Geist';src:url('https://www.nimalthas.com/email/Geist-Medium.woff2') format('woff2');font-weight:500}
  @font-face{font-family:'Geist Mono';src:url('https://www.nimalthas.com/email/GeistMono.woff2') format('woff2');font-weight:400}
</style>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#050505;padding:48px 16px;"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:540px;">
  <tr><td style="padding-bottom:30px;"><table cellpadding="0" cellspacing="0" role="presentation"><tr>
    <td style="padding-right:14px;"><img src="https://www.nimalthas.com/email/logo.png" width="44" height="44" alt="Nimalthas" style="display:block;"/></td>
    <td style="font-family:${mono};font-size:13px;letter-spacing:5px;color:#f4f1ea;">NIMALTHAS<span style="color:#c8e04e;">.</span></td>
  </tr></table></td></tr>
  <tr><td><table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#0b0d10;border:1px solid #232831;">
    <tr>${spectral}</tr>
    <tr><td colspan="8" style="padding:38px 36px;"><table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr><td style="font-family:${mono};font-size:10px;letter-spacing:4px;color:#c8e04e;padding-bottom:20px;">${opts.kicker}</td></tr>
      <tr><td style="font-family:${sans};font-size:26px;font-weight:500;color:#f4f1ea;padding-bottom:16px;letter-spacing:-0.5px;line-height:1.15;">${opts.heading}</td></tr>
      <tr><td style="font-family:${sans};font-size:15px;line-height:1.75;color:#a7adb8;padding-bottom:30px;">${opts.bodyHtml}</td></tr>
      ${cta}
    </table></td></tr>
  </table></td></tr>
  <tr><td style="font-family:${mono};font-size:9px;letter-spacing:2px;color:#5d646f;padding-top:24px;line-height:2;">NIMALTHAS IMAGING ENHANCERS<br/>LOCAL-FIRST INTELLIGENT IMAGING TOOLS &middot; NIMALTHAS.COM</td></tr>
</table></td></tr></table>`;
}
