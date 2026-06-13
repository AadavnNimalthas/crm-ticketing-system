import type { NextConfig } from "next";

const SUPABASE = "https://fohqcuufkqcrsfqzegsh.supabase.co";

/* Content Security Policy.
   - frame-ancestors 'none' blocks the auth page from being iframed
     (clickjacking). This is the headline fix and cannot be set via a
     <meta> tag, only a real header.
   - connect/img/font allowlists are scoped to self + Supabase. The MFA
     QR code arrives as a data: image, so data: is permitted for img.
   - 'unsafe-inline' on script/style is required because the site uses
     inline styles throughout and Next injects bootstrap scripts without
     a nonce on static routes. React auto-escapes output and the app has
     no dangerouslySetInnerHTML/eval, so the residual XSS surface is low. */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${SUPABASE} https://*.supabase.co`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
