import type { NextConfig } from "next";

// Nonce-based CSP would be stricter, but it requires opting every page into
// dynamic rendering (see next/dist/docs/01-app/02-guides/content-security-policy.md)
// and PayPal's button SDK injects its own inline <style> tag into the host
// page outside of our control, with no documented way to feed it a nonce.
// Getting that wrong would silently break the live checkout, so this uses
// Next's own documented "without nonces" fallback instead: 'unsafe-inline' for
// script/style, but everything else locked to 'self' plus only the PayPal
// origins the SDK actually needs.
const PAYPAL_ORIGINS = "https://*.paypal.com https://*.paypalobjects.com https://*.sandbox.paypal.com";
const isDev = process.env.NODE_ENV === "development";

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${PAYPAL_ORIGINS};
  style-src 'self' 'unsafe-inline' https://*.paypalobjects.com;
  img-src 'self' data: blob: ${PAYPAL_ORIGINS};
  font-src 'self' data:;
  connect-src 'self' ${PAYPAL_ORIGINS};
  frame-src 'self' https://*.paypal.com https://*.sandbox.paypal.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests;
`
  .replace(/\s{2,}/g, " ")
  .trim();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: cspHeader },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), payment=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
