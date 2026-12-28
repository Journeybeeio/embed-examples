// Proves the checks in examples/secure-embed-backend.ts. Run it with
// `pnpm test:secure-embed`. The keys are made here, and served over a local
// address the way Journeybee serves the real ones.

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, mock, test } from "node:test";

import {
  exportJWK,
  generateKeyPair,
  type JWK,
  type JWTPayload,
  SignJWT,
} from "jose";

import {
  createSecureEmbedVerifier,
  readSecureEmbedConfig,
  type SecureEmbedConfig,
  secureEmbedHeaders,
} from "../examples/secure-embed-backend";

const PAGE = "https://app.example.com";
const PORTAL = "https://portals.example.com";
const APP = "https://builder.example.com";
const COMPANY = randomUUID();
const PARTNER = randomUUID();
const CONTACT = randomUUID();
const MINUTE = 60_000;

type SigningKey = Awaited<ReturnType<typeof newKey>>;

const newKey = async (alg = "ES256") => {
  const { publicKey, privateKey } = await generateKeyPair(alg);
  const kid = randomUUID();
  const jwk: JWK = {
    ...(await exportJWK(publicKey)),
    kid,
    alg,
    use: "sig",
  };
  return { alg, kid, privateKey, jwk };
};

let served: SigningKey[] = [];
let fetches = 0;
const server = createServer((_req, res) => {
  fetches += 1;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ keys: served.map((key) => key.jwk) }));
});

let key: SigningKey;
let config: SecureEmbedConfig;
let verify: ReturnType<typeof createSecureEmbedVerifier>;

const sign = (
  claims: JWTPayload = {},
  { signer = key, typ = "jb-secure-embed+jwt" } = {},
) => {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    iss: PORTAL,
    aud: PAGE,
    sub: CONTACT,
    jti: randomUUID(),
    iat: now,
    exp: now + 120,
    purpose: "secure_embed",
    company: COMPANY,
    partner: PARTNER,
    contact: CONTACT,
    preview: false,
    ...claims,
  })
    .setProtectedHeader({ alg: signer.alg, typ, kid: signer.kid })
    .sign(signer.privateKey);
};

const warn = mock.method(console, "warn", () => undefined);

before(async () => {
  key = await newKey();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  config = {
    publicKeysUrl: new URL(`http://127.0.0.1:${port}/jwks.json`),
    issuer: PORTAL,
    companyId: COMPANY,
    pageOrigin: PAGE,
    frameOrigins: [PORTAL],
  };
});

beforeEach(() => {
  mock.timers.reset();
  served = [key];
  fetches = 0;
  verify = createSecureEmbedVerifier(config);
});

after(() => {
  mock.timers.reset();
  server.closeAllConnections();
  server.close();
});

test("accepts a valid token and names its partner", async () => {
  assert.deepEqual(await verify(await sign()), {
    preview: false,
    partnerId: PARTNER,
    contactId: CONTACT,
  });
});

test("a preview never carries a partner id", async () => {
  for (const partner of [null, PARTNER]) {
    const token = await sign({ partner, contact: null, preview: true });
    assert.deepEqual(await verify(token), { preview: true });
  }
});

test("refuses a missing or malformed token", async () => {
  for (const token of [undefined, null, "", "nonsense", "a.b.c"]) {
    assert.equal(await verify(token), null);
  }
});

test("refuses an expired token, and one with no expiry", async () => {
  const token = await sign();
  assert.notEqual(await verify(token), null);
  mock.timers.enable({ apis: ["Date"], now: Date.now() + 2 * MINUTE });
  assert.equal(await verify(token), null);
  assert.equal(await verify(await sign({ exp: undefined })), null);
});

test("refuses an altered token", async () => {
  const [header, payload, signature] = (await sign()).split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  const altered = Buffer.from(
    JSON.stringify({ ...claims, partner: randomUUID() }),
  ).toString("base64url");
  assert.equal(await verify(`${header}.${altered}.${signature}`), null);
});

test("refuses a token signed by another key that claims a known key id", async () => {
  const impostor = { ...(await newKey()), kid: key.kid };
  assert.equal(await verify(await sign({}, { signer: impostor })), null);
});

test("refuses other algorithms, even with the public key as the secret", async () => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: PORTAL,
    aud: PAGE,
    exp: now + 120,
    purpose: "secure_embed",
    company: COMPANY,
    partner: PARTNER,
    contact: CONTACT,
    preview: false,
  };
  const typ = "jb-secure-embed+jwt";
  const hmac = await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ, kid: key.kid })
    .sign(new TextEncoder().encode(JSON.stringify(key.jwk)));
  assert.equal(await verify(hmac), null);

  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "none", typ })}.${encode(claims)}.`;
  assert.equal(await verify(unsigned), null);
});

test("takes ES256 only, even when the key set holds another kind of key", async () => {
  for (const alg of ["ES384", "RS256"]) {
    const other = await newKey(alg);
    served = [key, other];
    verify = createSecureEmbedVerifier(config);
    assert.notEqual(await verify(await sign()), null);
    assert.equal(await verify(await sign({}, { signer: other })), null, alg);
  }
});

const CLAIM_FAILED = "ERR_JWT_CLAIM_VALIDATION_FAILED";
const refusedClaims: [string, JWTPayload, string][] = [
  ["a wrong audience", { aud: "https://other.example.com" }, `${CLAIM_FAILED}: aud`],
  ["no audience", { aud: undefined }, `${CLAIM_FAILED}: aud`],
  ["a wrong issuer", { iss: "https://evil.example.com" }, `${CLAIM_FAILED}: iss`],
  ["a wrong purpose", { purpose: "portal_session" }, "wrong purpose"],
  ["another company", { company: randomUUID() }, "wrong company"],
  ["no preview flag", { preview: undefined }, "no preview flag"],
  ["no partner outside a preview", { partner: null }, "no partner"],
  ["no contact outside a preview", { contact: null }, "no contact"],
];
for (const [name, claims, reason] of refusedClaims) {
  test(`refuses ${name}, and logs only the reason`, async () => {
    warn.mock.resetCalls();
    assert.equal(await verify(await sign(claims)), null);
    assert.deepEqual(
      warn.mock.calls.map((call) => call.arguments),
      [[`Secure Embed: token refused (${reason})`]],
    );
  });
}

test("never lets a framework cache the public keys", async () => {
  const request = mock.method(globalThis, "fetch");
  try {
    assert.notEqual(await verify(await sign()), null);
    assert.deepEqual(
      request.mock.calls.map((call) => call.arguments[1]?.cache),
      ["no-store"],
    );
  } finally {
    request.mock.restore();
  }
});

test("a verifier can't be made without each value it checks against", () => {
  for (const name of [
    "publicKeysUrl",
    "issuer",
    "companyId",
    "pageOrigin",
  ] as const) {
    const incomplete = { ...config, [name]: undefined };
    assert.throws(
      () => createSecureEmbedVerifier(incomplete as unknown as SecureEmbedConfig),
      new RegExp(`${name} is not set`),
    );
  }
});

test("refuses a wrong typ", async () => {
  assert.equal(await verify(await sign({}, { typ: "JWT" })), null);
});

test("follows a key rotation, then refuses the key once it is removed", async () => {
  const start = Date.now();
  mock.timers.enable({ apis: ["Date"], now: start });
  assert.notEqual(await verify(await sign()), null);

  const nextKey = await newKey();
  served = [nextKey, key];
  mock.timers.setTime(start + 11_000);
  assert.notEqual(await verify(await sign({}, { signer: nextKey })), null);
  assert.notEqual(await verify(await sign()), null, "old key still served");
  assert.equal(fetches, 2);

  served = [nextKey];
  mock.timers.setTime(start + 11_000 + 5 * MINUTE);
  assert.equal(await verify(await sign()), null, "old key removed");
  assert.notEqual(await verify(await sign({}, { signer: nextKey })), null);
});

test("made-up key ids don't cause a fetch each", async () => {
  await verify(await sign());
  const stranger = await newKey();
  for (let i = 0; i < 5; i += 1) {
    assert.equal(await verify(await sign({}, { signer: stranger })), null);
  }
  assert.equal(fetches, 1);
});

test("refuses to start with a missing or unsafe setting", () => {
  const settings = {
    SECURE_EMBED_PUBLIC_KEYS_URL: `${PORTAL}/api/secure-embed/${COMPANY}/jwks.json`,
    SECURE_EMBED_ISSUER: PORTAL,
    SECURE_EMBED_COMPANY_ID: COMPANY,
    SECURE_EMBED_PAGE_ORIGIN: PAGE,
    SECURE_EMBED_FRAME_ORIGINS: `${PORTAL}/, ${APP},${PORTAL}`,
  };
  Object.assign(process.env, settings);
  const { frameOrigins } = readSecureEmbedConfig();
  assert.deepEqual(frameOrigins, [PORTAL, APP], "duplicates removed");
  assert.equal(
    secureEmbedHeaders(frameOrigins)["Content-Security-Policy"],
    `frame-ancestors ${PORTAL} ${APP}`,
  );
  assert.equal(
    secureEmbedHeaders([])["Content-Security-Policy"],
    "frame-ancestors 'none'",
  );

  for (const name of Object.keys(settings)) {
    process.env[name] = "";
    assert.throws(readSecureEmbedConfig, new RegExp(name));
    Object.assign(process.env, settings);
  }
  const badOrigins = [
    "",
    "*",
    "https://*.example.com",
    "http://example.com",
    `${PORTAL}/path`,
  ];
  for (const value of badOrigins) {
    process.env.SECURE_EMBED_FRAME_ORIGINS = [PORTAL, value, APP].join(",");
    assert.throws(readSecureEmbedConfig, /SECURE_EMBED_FRAME_ORIGINS/, value);
  }
});
