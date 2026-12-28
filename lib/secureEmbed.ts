import type { ServerResponse } from "node:http";

import {
  createSecureEmbedVerifier,
  readSecureEmbedConfig,
  secureEmbedHeaders,
} from "@/examples/secure-embed-backend";

// SERVER ONLY. Shared by pages/secure-embed.tsx and its API route. The check
// itself is the copy-paste file in examples/, so what runs and is tested here is
// exactly what you copy.

const setUp = () => {
  const config = readSecureEmbedConfig();
  return { config, verify: createSecureEmbedVerifier(config) };
};

let secureEmbed: ReturnType<typeof setUp> | null = null;

/** Built once, because it holds the public keys. Null when not configured. */
export const getSecureEmbed = () => {
  try {
    secureEmbed ??= setUp();
    return secureEmbed;
  } catch (error) {
    // Names the setting to fix. The viewer only sees the neutral message.
    console.error(error instanceof Error ? error.message : "Secure Embed setup");
    return null;
  }
};

export const setSecureEmbedHeaders = (
  res: ServerResponse,
  frameOrigins: string[],
) => {
  for (const [name, value] of Object.entries(secureEmbedHeaders(frameOrigins))) {
    res.setHeader(name, value);
  }
};
