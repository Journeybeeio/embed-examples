import { randomUUID } from "node:crypto";

import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";

// ─────────────────────────────────────────────────────────────────────────────
// SERVER ONLY. This handler runs on the Node server, never in the browser.
//
// It mints a short-lived SSO handoff token the embedded portal
// exchanges for a session. The signing secret is read from process.env and MUST
// NOT be a NEXT_PUBLIC_ var — anyone with it can impersonate any portal user.
//
// Keep this on the default Node runtime (not Edge): `jsonwebtoken` needs Node
// crypto.
// ─────────────────────────────────────────────────────────────────────────────

const SECRET = process.env.JOURNEYBEE_EMBED_SECRET; // jb_embed_…

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!SECRET) {
    return res.status(500).json({
      error: "Server not configured. Set JOURNEYBEE_EMBED_SECRET in .env.local.",
    });
  }

  // DEMO ONLY: the playground passes the subject so you can experiment. In
  // production you derive `sub` from YOUR authenticated session — never trust
  // the client for who the user is.
  const body = (req.body ?? {}) as {
    sub?: unknown;
    company?: unknown;
    partnershipUuid?: unknown;
  };
  const sub = typeof body.sub === "string" ? body.sub.trim() : "";
  // Your public company id (companies.uuid) — the token's issuer AND audience.
  // The numeric internal company id is never used here.
  const company = typeof body.company === "string" ? body.company.trim() : "";
  const partnershipUuid =
    typeof body.partnershipUuid === "string" && body.partnershipUuid.trim()
      ? body.partnershipUuid.trim()
      : undefined;

  if (!sub || !company) {
    return res.status(400).json({
      error: "Missing `sub` (subject) or `company` (your public company id).",
    });
  }

  const now = Math.floor(Date.now() / 1000);
  const token = jwt.sign(
    {
      iss: company, // issuer — your public company id (companies.uuid)
      sub, // the user to sign in
      aud: company, // audience — same public company id; binds the token to this tenant
      ...(partnershipUuid ? { partnership_uuid: partnershipUuid } : {}),
      iat: now,
      exp: now + 60, // short-lived; the portal enforces exp ≤ iat + 120s
      jti: randomUUID(), // single-use — replays are rejected
    },
    SECRET,
    { algorithm: "HS256" },
  );

  // The SDK reads the token as response.text().
  res.setHeader("Content-Type", "text/plain");
  return res.status(200).send(token);
}
