// Public, browser-safe configuration. Only `NEXT_PUBLIC_*` vars are inlined into
// the client bundle by Next.js — the embed signing secret is NOT here on purpose
// (it lives server-side, read only by pages/api/portal-embed-token.ts).

export const DEFAULT_FORMS_BASE_URL = "https://forms.journeybee.io";

/** Forms loader origin. Falls back to production. Override via NEXT_PUBLIC_FORMS_BASE_URL. */
export const FORMS_BASE_URL =
  process.env.NEXT_PUBLIC_FORMS_BASE_URL?.replace(/\/$/, "") ||
  DEFAULT_FORMS_BASE_URL;

/**
 * Default portal host for the Portal playground (still editable in the UI).
 * Set NEXT_PUBLIC_PORTAL_HOST to your tunnel host for local testing, e.g. an
 * ngrok domain pointed at the portal (`ngrok http --domain=<host> 4202`).
 * Scheme/trailing slash are stripped — the SDK assumes https.
 */
export const PORTAL_HOST = (process.env.NEXT_PUBLIC_PORTAL_HOST || "")
  .replace(/^https?:\/\//, "")
  .replace(/\/$/, "");
