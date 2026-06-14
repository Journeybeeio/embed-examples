// SSO token handoff — BACKEND ONLY.
//
// This runs on YOUR server, after you've authenticated the user yourself. It
// mints a short-lived token the embedded portal exchanges for a session.
//
// NEVER ship the signing secret to the browser, and never mint a token for a
// user you haven't authenticated — the token IS the impersonation.

import { randomUUID } from "node:crypto";

import jwt from "jsonwebtoken";

// Issued once in Journeybee (Settings → Portal Settings → Embed Signing Keys).
// Store as a server-side secret; rotate by issuing a new key and revoking old.
const EMBED_SIGNING_SECRET = process.env.JOURNEYBEE_EMBED_SECRET!; // jb_embed_…

// Your public company id (companies.uuid) — Portal Settings → Embedded Portal.
const COMPANY_UUID = "YOUR_COMPANY_ID";

export function mintPortalEmbedToken(user: {
  email: string;
  partnershipUuid?: string;
}): string {
  const now = Math.floor(Date.now() / 1000);

  return jwt.sign(
    {
      iss: COMPANY_UUID, // issuer — your public company id (companies.uuid)
      sub: user.email, // the user to sign in
      aud: COMPANY_UUID, // audience — same public company id (binds the tenant)
      // Optional explicit partnership target (required for JIT provisioning of
      // a brand-new user, if you've enabled it):
      partnership_uuid: user.partnershipUuid,
      iat: now,
      exp: now + 60, // keep it short; the portal enforces exp ≤ iat + 120s
      jti: randomUUID(), // unique — single-use; replays are rejected
    },
    EMBED_SIGNING_SECRET,
    { algorithm: "HS256" },
  );
}

// Example: an Express handler the browser calls to get a token.
//
//   app.post("/api/portal-embed-token", requireAuth, (req, res) => {
//     const token = mintPortalEmbedToken({ email: req.user.email });
//     res.type("text/plain").send(token);
//   });
