// Secure Embed token check: BACKEND ONLY.
//
// A Secure Embed block in a Journeybee room shows a page from YOUR website and
// adds `?jb_token=<token>` to its link. The token says which partner is looking.
// Your page must show nothing until your server has checked that token.
//
// There is no secret here. Journeybee signs with a private key it never shares,
// and you check with the public keys at your "Public key address".
//
// Needs `jose` 6 and Node 20.19 or newer (on Node 22, 22.12 or newer).

import { createRemoteJWKSet, customFetch, errors, jwtVerify } from "jose";

export interface SecureEmbedConfig {
  /** "Public key address" in the Secure Embed block's settings. */
  publicKeysUrl: URL;
  /** The Journeybee portal address for your region. Not your custom domain. */
  issuer: string;
  /** Your company id: the uuid inside the public key address. */
  companyId: string;
  /** The origin of the page YOU serve, e.g. https://app.example.com. */
  pageOrigin: string;
  /**
   * The only sites that may put your page in a frame: your partner portal (your
   * custom domain if you have one) and the Journeybee app, for the room builder.
   */
  frameOrigins: string[];
}

/**
 * Who is looking. A preview carries no partner id on purpose, so there is
 * nothing to look real data up with.
 */
export type SecureEmbedViewer =
  | { preview: true }
  | { preview: false; partnerId: string; contactId: string };

// ─── Settings ────────────────────────────────────────────────────────────────

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

// Throws when a setting is missing. This matters: jose skips the audience or
// issuer check when it is given `undefined`.
const parseText = (name: string, value: string | undefined): string => {
  const text = value?.trim();
  if (!text) throw new Error(`Secure Embed: ${name} is not set`);
  return text;
};

const parseUrl = (name: string, value: string | undefined): URL => {
  const text = parseText(name, value);
  const url = URL.canParse(text) ? new URL(text) : null;
  const isAllowed =
    url !== null &&
    /^[a-z0-9.-]+$/.test(url.hostname) && // no wildcards
    (url.protocol === "https:" ||
      (url.protocol === "http:" && LOCAL_HOSTS.includes(url.hostname)));
  if (!isAllowed) throw new Error(`Secure Embed: ${name} must be an https URL`);
  return url;
};

const parseOrigin = (name: string, value: string | undefined): string => {
  const url = parseUrl(name, value);
  if (url.href !== `${url.origin}/`) {
    throw new Error(`Secure Embed: ${name} must be an origin, with no path`);
  }
  return url.origin;
};

/** Comma separated. One bad entry refuses the whole list. */
const parseOrigins = (name: string, value: string | undefined): string[] => [
  ...new Set(
    parseText(name, value)
      .split(",")
      .map((entry) => parseOrigin(name, entry)),
  ),
];

/**
 * Every expected value comes from your own settings. Never take one from the
 * request: a key address read from the token, or an audience read from the Host
 * header, lets the sender choose what they are checked against.
 */
export const readSecureEmbedConfig = (): SecureEmbedConfig => {
  const read = <T>(
    parse: (name: string, value: string | undefined) => T,
    name: string,
  ): T => parse(name, process.env[name]);
  return {
    publicKeysUrl: read(parseUrl, "SECURE_EMBED_PUBLIC_KEYS_URL"),
    issuer: read(parseOrigin, "SECURE_EMBED_ISSUER"),
    companyId: read(parseText, "SECURE_EMBED_COMPANY_ID"),
    pageOrigin: read(parseOrigin, "SECURE_EMBED_PAGE_ORIGIN"),
    frameOrigins: read(parseOrigins, "SECURE_EMBED_FRAME_ORIGINS"),
  };
};

// ─── The check ───────────────────────────────────────────────────────────────

const isId = (value: unknown): value is string =>
  typeof value === "string" && value !== "";

/** Logs why, in a word or a code. Never pass it the token or a value from it. */
const refuse = (reason: string): null => {
  console.warn(`Secure Embed: token refused (${reason})`);
  return null;
};

const reasonFor = (error: unknown): string => {
  // Which claim was wrong ("aud", "iss"), not what it held.
  if (error instanceof errors.JWTClaimValidationFailed) {
    return `${error.code}: ${error.claim}`;
  }
  return error instanceof errors.JOSEError ? error.code : "keys unavailable";
};

/**
 * Returns a function that answers who the token names, or null for any token
 * that must be refused. Create it ONCE and reuse it: it holds the public keys.
 */
export const createSecureEmbedVerifier = (config: SecureEmbedConfig) => {
  // Checked again here, in case you build the config yourself: a missing issuer
  // or page origin would switch that check off without an error.
  const publicKeysUrl = parseUrl("publicKeysUrl", config.publicKeysUrl?.href);
  const issuer = parseOrigin("issuer", config.issuer);
  const pageOrigin = parseOrigin("pageOrigin", config.pageOrigin);
  const companyId = parseText("companyId", config.companyId).toLowerCase();

  const publicKeys = createRemoteJWKSet(publicKeysUrl, {
    // Some frameworks cache every fetch. The Next.js 14 App Router can keep this
    // answer for a year, and then a removed key goes on working.
    [customFetch]: (url, options) =>
      fetch(url, { ...options, cache: "no-store" }),
    // A key we don't know makes us fetch the keys again, so rotating keys in
    // Journeybee needs no change here. For this long after a successful fetch we
    // don't, so made-up key ids can't cause a fetch each. A brand new key may
    // have to wait that long. After a failed fetch the next token tries again.
    cooldownDuration: 10_000,
    // Fetch again after this long anyway, so a key you removed in Journeybee
    // stops working here within 5 minutes.
    cacheMaxAge: 5 * 60_000,
  });

  return async (
    token: string | null | undefined,
  ): Promise<SecureEmbedViewer | null> => {
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, publicKeys, {
        algorithms: ["ES256"],
        typ: "jb-secure-embed+jwt",
        issuer,
        // The most important check. Without it, a token made for another site
        // would also open yours.
        audience: pageOrigin,
        requiredClaims: ["exp"], // jose checks exp, but only if it is there
      });
      if (payload.purpose !== "secure_embed") return refuse("wrong purpose");
      if (payload.company !== companyId) return refuse("wrong company");

      if (payload.preview === true) return { preview: true };
      if (payload.preview !== false) return refuse("no preview flag");
      if (!isId(payload.partner)) return refuse("no partner");
      if (!isId(payload.contact)) return refuse("no contact");
      return {
        preview: false,
        partnerId: payload.partner,
        contactId: payload.contact,
      };
    } catch (error) {
      // Never log the error object itself: jose puts the token's contents on it.
      return refuse(reasonFor(error));
    }
  };
};

/** Reads the token your page sends as `Authorization: Bearer <token>`. */
export const readBearerToken = (header: string | undefined): string | null =>
  header?.match(/^Bearer ([^\s]+)$/i)?.[1] ?? null;

/** Send these with the page itself AND with its data. */
export const secureEmbedHeaders = (
  frameOrigins: string[],
): Record<string, string> => ({
  // Only the sites you listed may put this page in a frame. None listed: nobody.
  "Content-Security-Policy": `frame-ancestors ${frameOrigins.join(" ") || "'none'"}`,
  // One partner's page must never be served to another from a cache.
  "Cache-Control": "no-store",
  // The first link holds the token: never pass it on to other sites.
  "Referrer-Policy": "no-referrer",
});

// Example: Express.
//
//   const config = readSecureEmbedConfig();
//   const verifySecureEmbedToken = createSecureEmbedVerifier(config);
//
//   app.get("/partner-page", (req, res) => {
//     // Holds no partner data. It loads secure-embed-frontend.ts.
//     res.set(secureEmbedHeaders(config.frameOrigins)).sendFile(PAGE_FILE);
//   });
//
//   app.get("/api/partner-data", async (req, res) => {
//     res.set(secureEmbedHeaders(config.frameOrigins));
//     const token = readBearerToken(req.headers.authorization);
//     const viewer = await verifySecureEmbedToken(token);
//     if (!viewer) return res.status(401).json({ error: "Not available" });
//     if (viewer.preview) return res.json({ preview: true, ...SAMPLE_DATA });
//     // Use viewer.partnerId and nothing from the request to pick the data.
//     return res.json(await findDataForPartner(viewer.partnerId));
//   });
