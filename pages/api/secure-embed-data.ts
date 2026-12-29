import type { NextApiRequest, NextApiResponse } from "next";

import { readBearerToken } from "@/examples/secure-embed-backend";
import { getSecureEmbed, setSecureEmbedHeaders } from "@/lib/secureEmbed";
import {
  findDataForPartner,
  PREVIEW_DATA,
  type SecureEmbedData,
} from "@/lib/secureEmbedSampleData";

// SERVER ONLY. The data behind /secure-embed. The token is checked on every
// request, and the partner comes from the checked token and nowhere else.

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SecureEmbedData | { error: string }>,
) {
  const secureEmbed = getSecureEmbed();
  setSecureEmbedHeaders(res, secureEmbed?.config.frameOrigins ?? []);

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!secureEmbed) return res.status(500).json({ error: "Not available" });

  // The same answer whatever is wrong with the token.
  const viewer = await secureEmbed.verify(
    readBearerToken(req.headers.authorization),
  );
  if (!viewer) return res.status(401).json({ error: "Not available" });

  if (viewer.preview) {
    return res.status(200).json({ status: "preview", data: PREVIEW_DATA });
  }
  const data = await findDataForPartner(viewer.partnerId);
  return res.status(200).json(data ? { status: "ok", data } : { status: "no_data" });
}
