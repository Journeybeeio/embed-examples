import type { PortalState } from "@/lib/types";

/**
 * The backend route a customer pastes into THEIR server to mint SSO tokens.
 * Server-only — the signing secret must never reach the browser.
 */
export const buildPortalBackendSnippet = (s: PortalState): string => {
  const partnership = s.partnershipUuid
    ? `\n      partnership_uuid: ${JSON.stringify(s.partnershipUuid)},`
    : `\n      // partnership_uuid: "...",  // required for JIT-provisioning a new user`;

  return `// pages/api/portal-embed-token.ts  —  SERVER ONLY (Node runtime)
//
// Mints a short-lived SSO handoff token AFTER you've authenticated the user
// yourself. Never ship JOURNEYBEE_EMBED_SECRET to the browser.
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";

const SECRET = process.env.JOURNEYBEE_EMBED_SECRET!; // jb_embed_…
const COMPANY_UUID = "${s.company || "your-company-id"}"; // your public company id (companies.uuid)

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  // Derive the user from YOUR authenticated session — never trust the client.
  const sub = ${s.subject ? JSON.stringify(s.subject) : "req.session.user.email"};

  const now = Math.floor(Date.now() / 1000);
  const token = jwt.sign(
    {
      iss: COMPANY_UUID,
      sub,
      aud: COMPANY_UUID,${partnership}
      iat: now,
      exp: now + 60, // short-lived; the portal enforces exp ≤ iat + 120s
      jti: randomUUID(), // single-use — replays are rejected
    },
    SECRET,
    { algorithm: "HS256" },
  );

  res.setHeader("Content-Type", "text/plain");
  res.status(200).send(token);
}`;
};
