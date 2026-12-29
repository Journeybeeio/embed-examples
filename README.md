# Journeybee Embed Examples

A live **playground** and copy-paste **examples** for embedding Journeybee on your
own website. There are two things you can embed:

- **Lead forms** — a one-line `<script>` SDK that renders a Journeybee
  lead-capture form anywhere. No package install.
- **Partner portal** — the [`@journeybee/embed`](https://www.npmjs.com/package/@journeybee/embed)
  SDK that embeds the partner portal in an iframe with a secure postMessage
  bridge. Your backend mints a short-lived SSO token, so the user is signed in
  with no second login.

There is also a working example of the reverse: a page on **your** site that a
[Secure Embed](#secure-embed) block shows inside your Journeybee portal.

Each section gives you a controls panel (your own props), a **live preview**, a
**generated copy-paste snippet**, and a **live event log** so you can see exactly
what the embed emits.

> **Clone, install, run:**
> ```bash
> pnpm install
> cp .env.example .env.local   # fill in values (see below)
> pnpm dev                     # http://localhost:3000
> ```

---

## What's public vs secret

| Value | Where it goes | Public? |
| --- | --- | --- |
| Form UUID, company slug | client snippet | ✅ public |
| Portal host, **company id** (uuid), `init` | client snippet | ✅ public |
| Form customization JSON | client snippet | ✅ public |
| `NEXT_PUBLIC_FORMS_BASE_URL` | client bundle | ✅ public |
| **Embed signing key** (`jb_embed_…`) | `.env.local`, server only | 🔒 **secret** |

> ⚠️ **The signing key is the single most dangerous value.** Anyone holding it
> can mint a token for any user and impersonate them. It lives **only** in
> `.env.local`, is read **only** by `pages/api/portal-embed-token.ts`, and must
> **never** be given a `NEXT_PUBLIC_` prefix or shipped to the browser.

### `.env.local`

```bash
# Public — which forms loader to fetch (default production).
NEXT_PUBLIC_FORMS_BASE_URL=https://forms.journeybee.io

# Public — your portal's custom domain (https assumed), e.g. partners.acme.com.
NEXT_PUBLIC_PORTAL_HOST=partners.acme.com

# Secret — server-only, used to mint portal SSO tokens.
JOURNEYBEE_EMBED_SECRET=jb_embed_…    # Settings → Portal Settings → Embed Signing Keys
```

Your **company id** (the public `companies.uuid`) goes in the Portal playground
UI, not here — it's public (the token's `iss` + `aud`). The numeric internal
company id is never used.

---

## Forms

The forms loader (`${FORMS_BASE_URL}/api/embed`) defines a global
`window.journeybee('init', formUuid, container, options)`. The simplest embed:

```html
<div id="jb-form"></div>
<script src="https://forms.journeybee.io/api/embed"></script>
<script>
  window.journeybee("init", "YOUR_FORM_UUID", document.getElementById("jb-form"), {
    companyName: "your-company-slug",
    onSuccess: (data) => console.log("submitted", data),
  });
</script>
```

- **`customization`** is validated against the same schema the forms server
  enforces — colors must be hex/rgb/rgba, sizes must include units. The
  playground shows you validation errors before you ever hit the wire.
- **`prefill`** values are sent as `prefill_<key>` query params.
- Callbacks: `onReady`, `onSuccess`, `onError`, `onValidation`. Set `debug: true`
  to log postMessages to the console.

The forms base URL only controls **which loader** you fetch; the embedded form's
own origin is decided by the forms server (production vs your local
`pnpm forms` on `localhost:4201`).

See `examples/forms-vanilla.html` and `examples/forms-react.tsx`.

---

## Partner portal

```bash
pnpm add @journeybee/embed
```

```ts
import { createPortalEmbed } from "@journeybee/embed";

// Your backend mints a short-lived SSO token for the signed-in user (see below).
const token = await fetch("/api/portal-embed-token", { method: "POST" }).then((r) => r.text());

const embed = createPortalEmbed({
  target: "#portal",
  portalHost: "portals.journeybee.io", // where the portal is served (or your custom domain)
  company: "YOUR_COMPANY_ID",         // your public company id — Portal Settings → Embedded Portal
  token,                              // backend-minted SSO token — see "Authentication" below
});
```

### Prerequisites (one-time, in your Journeybee account)

1. Enable the **Embedded Portal** module (Settings → Portal Settings).
2. Copy your **company id** (`companies.uuid`, shown there) and pass it as
   `company`. It identifies your tenant — **embedding does not require a custom
   domain**.
3. Add the **origin of the page that embeds the portal** to the **embed domain
   allowlist** (same screen).
4. Create an **Embed Signing Key** (shown once, `jb_embed_…`) — your backend
   signs SSO tokens with it (see Authentication below).

> `portalHost` is just **where the portal is served** — the shared
> `portals.journeybee.io` by default, or your own custom domain if you have one.
> It's independent of `company`: a custom domain is for branded top-level portal
> access, embedding only needs the company id + the allowlist.

> **Your host page must be HTTPS on a real (dotted) domain.** The portal only
> allows itself to be framed by origins in your allowlist, served over `https://`
> on the default port — so `http://localhost:3000` (or any custom port) can't
> frame it. For local development, **tunnel or deploy** your host page (see the
> runbook). The authenticated session cookie is `SameSite=None; Secure`, which
> also requires HTTPS.

### Authentication (SSO token handoff)

Embedding signs the user in with a **backend-minted SSO token** — no second
login, no popup. Your backend (which has already authenticated the user) mints a
short-lived token; the iframe exchanges it for a portal session. This repo's
`pages/api/portal-embed-token.ts` is a working reference (server-only, reads the
secret from `.env.local`). The token claims: `iss` (your public company id), `sub`
(the user), `aud` (your public company id, `companies.uuid`), optional
`partnership_uuid`, `iat`, `exp ≤ iat+120s`, single-use `jti`.

> The signing key is the keys to the kingdom — anyone with it can mint a token
> for any user. Keep it server-side only: never `NEXT_PUBLIC_`, never in browser
> code.

See `examples/portal-react.tsx`, `examples/portal-vanilla.html`, and
`examples/backend-mint-token.ts`.

> Once the token is exchanged, the iframe renders the partner's **real portal**
> (their partnerships, rooms, deals, resources…) signed in, in embed mode — not a
> stub. This playground exercises the full auth handoff + postMessage bridge.

---

## Secure Embed

A **Secure Embed** block goes the other way round from the two embeds above: it
shows a page from **your** website inside a room in your Journeybee partner
portal. Journeybee adds a short-lived signed token to the link, so your page
knows which partner is looking and can show only that partner's data.

> **This is not the partner portal embed.** There is no shared secret: you check
> the token with public keys, and `JOURNEYBEE_EMBED_SECRET` plays no part. The
> token also doesn't sign anyone in to Journeybee. All it does is tell your page
> who is looking.

| File | What it is |
| --- | --- |
| `examples/secure-embed-backend.ts` | Copy this to your server: the token check |
| `examples/secure-embed-frontend.ts` | Copy this to your page: sends the token, asks for new ones |
| `pages/secure-embed.tsx` | A working page that runs both files |
| `pages/api/secure-embed-data.ts` | The data behind it, checked on every request |
| `lib/secureEmbedSampleData.ts` | Made-up data, and where your own lookup goes |

### Setup

1. In Journeybee, add a **Secure Embed** block to a room. Set its link to your
   page, for example `https://app.example.com/secure-embed`, and copy the
   **Public key address** from the block's settings.
2. Set these on your server (`.env.local` in this repo). None of them is secret,
   but they decide who is let in, so never read them from the request.

   | Setting | Value |
   | --- | --- |
   | `SECURE_EMBED_PUBLIC_KEYS_URL` | The public key address you copied |
   | `SECURE_EMBED_ISSUER` | The start of that address, e.g. `https://portals.journeybee.io` |
   | `SECURE_EMBED_COMPANY_ID` | Your company id: the uuid inside that address |
   | `SECURE_EMBED_PAGE_ORIGIN` | Your own site, e.g. `https://app.example.com` |
   | `SECURE_EMBED_FRAME_ORIGINS` | The sites that may show your page in a frame, separated by commas (see below) |

   `SECURE_EMBED_FRAME_ORIGINS` takes exact origins, with no paths and no
   wildcards. One wrong entry refuses the whole list. Put in it:

   | Entry | Why |
   | --- | --- |
   | Where partners open your portal: your custom domain if you have one, otherwise the same as the issuer | Partners see your page here |
   | The Journeybee app for your region: `https://app.journeybee.io` (EU) or `https://au.app.journeybee.io` (AU) | The block also shows in the room builder. The builder only ever gets preview tokens with no partner in them |
   | Your own website, only if it embeds the partner portal itself | Browsers check every page around yours, not only the nearest one |

3. Replace `findDataForPartner` with your own lookup. Save the Journeybee partner
   id on your own account records so you can match the two.
4. Open the room in the portal as a partner.

The example needs Node 20.19 or newer (on Node 22, 22.12 or newer) to load `jose`.

### What is in the token

The link gets `?jb_token=<token>`. It is a JWT signed with ES256, with the type
`jb-secure-embed+jwt` and the id of the signing key (`kid`) in its header.

| Claim | Meaning |
| --- | --- |
| `iss` | The Journeybee portal address for your region |
| `aud` | The origin of your page: the only site this token is for |
| `sub` | The contact's id. Left out of previews |
| `jti` | A unique id for this token |
| `iat`, `exp` | When it was made, and when it stops working (2 minutes later) |
| `purpose` | Always `secure_embed` |
| `company` | Your company id |
| `partner` | The partner's id. Can be `null` in a preview |
| `contact` | The contact's id. `null` in a preview |
| `preview` | `true` when someone from your own team is looking |

It holds no names or emails.

### What your server must check, and why

**Check `aud` above all.** The signature only proves that Journeybee made the
token. `aud` proves it was made for *your* site. Without that check, a token made
for a different site would open yours too. Compare it with your own setting, never
with the request's `Host` header, because the sender chooses that header.

| Check | What goes wrong without it |
| --- | --- |
| Signature, against your public key address | Anyone can write their own token |
| Algorithm is ES256 and nothing else | A token can pick a weaker check for itself |
| `aud` is your page's origin | A token for another site works on yours |
| `iss` is your Journeybee portal address | A token from somewhere else is accepted |
| `exp` is there and has not passed | An old link keeps working |
| `typ` and `purpose` | Another kind of token is mistaken for this one |
| `company` is your company | Another company's partner is let in |
| `preview` is `false` before showing real data | A preview shows a real partner's data |

Four more rules the example follows:

- **Check on every data request**, not only the first one. The page keeps the
  token in memory and sends it each time. It uses no cookies, because browsers
  often block them in embedded pages.
- **Pick the data by the `partner` in the checked token** and nothing else.
- **Give the same answer for every bad token**, and log the reason without the
  token. The first link to your page holds the token, so keep `jb_token` out of
  your access logs and analytics too.
- **Let only the sites you listed frame the page**, with
  `Content-Security-Policy: frame-ancestors <your list>`. Don't send
  `X-Frame-Options`: it would block the portal as well.

### New tokens

A token lasts 2 minutes. The page asks Journeybee for another by sending
`{ type: "journeybee:secure-embed:refresh" }` to its parent window, and gets back
`{ type: "journeybee:secure-embed:token", token }`. The example asks after 75
seconds, and again whenever your server answers 401. It sends the request once to
each origin in `SECURE_EMBED_FRAME_ORIGINS`, by name. The browser delivers only the
one that matches the page around yours and logs a harmless console warning for the
others. It accepts a reply only from the parent window, on an origin in that list.
A request that fails gets no reply, so it stops waiting after 5 seconds
and asks again later.

### When you rotate keys

You change nothing on your side. Rotate in **Settings → Portal Settings → Secure
Embed Keys**.

- **After you rotate**, new tokens name a key your server hasn't seen, so it
  fetches the public keys again. It doesn't within 10 seconds of the last
  successful fetch, so a page opened in that moment may say it isn't available.
  It tries again by itself about 15 seconds later. If you write your own page, do
  that in `onToken`.
- **The old key keeps working** until you remove it. Tokens last 2 minutes, so you
  can remove it a few minutes after rotating.
- **After you remove it**, your server refuses it within 5 minutes, when its copy
  of the keys runs out. If a key may have leaked, restart your server to drop the
  copy at once.

### Try it locally

The block needs an `https` link, so use the tunnel.

1. **Before you start the tunnel, leave `JOURNEYBEE_EMBED_SECRET` empty** in
   `.env.local`. The block shows this server's address to every partner who opens
   the room, and this app also has a demo route, `/api/portal-embed-token`, that
   signs a portal sign-in for whoever asks. With the secret set, any of them could
   sign in to your portal as someone else. Do the same whenever other people can
   reach this app, for example when you deploy it.
2. Start the tunnel and copy its `https` address. A free one changes each time.

   ```bash
   pnpm tunnel                 # https://<random>.ngrok-free.app
   ```

   The script turns off ngrok's local inspector, which would keep the token, the
   request headers and the partner data. ngrok's dashboard also lists requests. It
   leaves out those values unless **full capture** is on in your ngrok account, so
   keep that off.
3. Set `SECURE_EMBED_PAGE_ORIGIN` to that address, with no path, and start the app:

   ```bash
   pnpm build && pnpm start    # http://localhost:3000
   ```

   Don't use `pnpm dev` with real tokens: it writes each full link, token
   included, to the console and to `.next/trace`.
4. Set the block's link to `https://<random>.ngrok-free.app/secure-embed`.
5. Open the room in the portal. As yourself you see the sample data marked
   **Preview**. As a partner you see "Nothing to show yet", until you put that
   partner's id in `lib/secureEmbedSampleData.ts`.

`pnpm test:secure-embed` proves the checks with keys it makes itself. It needs no
Journeybee account.

**If the block stays blank**, the site in your browser's address bar isn't in
`SECURE_EMBED_FRAME_ORIGINS`, or a setting is missing or wrong. Your server's log
names a wrong setting. Restart the app after a change.

**If it says "This page isn't available"**, look at your server's log. It gives the
reason and never the token:

| In the log | What to check |
| --- | --- |
| `... is not set`, `... must be ...` | The setting it names |
| `ERR_JWT_CLAIM_VALIDATION_FAILED: aud` | `SECURE_EMBED_PAGE_ORIGIN` is not the origin of the block's link |
| `ERR_JWT_CLAIM_VALIDATION_FAILED: iss` | `SECURE_EMBED_ISSUER` is not your region's portal address |
| `wrong company` | `SECURE_EMBED_COMPANY_ID` |
| `ERR_JWKS_NO_MATCHING_KEY` | The company id inside the public key address, or a key rotated seconds ago |
| `keys unavailable`, `ERR_JWKS_TIMEOUT`, `ERR_JOSE_GENERIC` | Your server can't read the public key address |
| `ERR_JWT_EXPIRED` | Normal now and then. If constant, your server's clock is wrong |

Links in your page can't take over the whole tab (`target="_top"` is blocked).
Use `target="_blank"` to open a new one. A tab opened from your page keeps the same
limits as the block, on whatever site it opens.

---

## Verification runbook

### Forms (no local stack required)

1. Create a published form in Journeybee; copy its UUID + your company slug into
   the Forms playground. Leave the base URL at `https://forms.journeybee.io`.
2. The preview mounts an iframe and the event log shows `ready`.
3. Submit the form → log shows `formSubmission:success`.
4. Edit `theme.colors.primary` to a valid hex → the form re-mounts with the new
   color. Type an invalid color (e.g. `blue`) → the editor shows the error and
   keeps the last valid value.
5. Copy the **HTML** snippet into a scratch `.html` file and open it — identical.

_Local Journeybee dev:_ run `pnpm forms` (port 4201) and set the base URL to
`http://localhost:4201`.

### Portal — test against your live portal

Your portal is already hosted by Journeybee on your **custom domain** (e.g.
`partners.acme.com`) over HTTPS — that's your `portalHost`. You don't run or
deploy the portal yourself. The only requirement on **your** side is that the
**page embedding the portal is also served over HTTPS on a real domain** — the
portal only lets an allow-listed `https://` origin frame it, so
`http://localhost:3000` can't (the browser blocks it with a `frame-ancestors`
CSP error → a blank iframe). Give your host page an HTTPS origin one of two ways:

```bash
pnpm dev          # the playground on http://localhost:3000
pnpm tunnel       # = ngrok http 3000 --inspect=false  → an https://<random>.ngrok-free.app URL
```

…or **deploy** the playground (or your own site) to any HTTPS host (Vercel, etc.).

Then:

1. **Allowlist your host-page origin.** In Journeybee → Settings → Portal
   Settings, add the tunnel/deploy host (e.g. `<random>.ngrok-free.app`) to the
   **embed domain allowlist**. An ngrok URL changes each restart, so re-add it
   (or reserve an ngrok domain / deploy for a stable host).
2. **Point the playground at your portal.** Set `NEXT_PUBLIC_PORTAL_HOST` in
   `.env.local` to where your portal is served (the shared host or your custom
   domain), enter your **Company id** in the Portal controls, then **open the
   playground via its HTTPS URL** (the tunnel/deploy URL — not `localhost`).

3. **Sign in (SSO token).** Put `JOURNEYBEE_EMBED_SECRET` in `.env.local` and your
   **Company id** (the public uuid) in the Portal controls; set a **Subject**
   email (an existing portal user, or enable
   JIT and supply a Partnership UUID), click **Mount** → `mint:ok` →
   `portal:authenticated` (no popup). Your real backend mints this token the same
   way `pages/api/portal-embed-token.ts` does. Test **Sign out**.

> Both origins are HTTPS here. Safari/Brave partition third-party cookies (ITP),
> so an embedded session may not stick there — if it doesn't, verify in Chrome
> first.

**Common failures:** blank iframe + a `frame-ancestors` error in the console →
your host page isn't an HTTPS dotted domain that's in the embed allowlist. Blank
portal / 404 → host not allowlisted, portal domain not verified, or the Embedded
Portal module is off. Token 401 → user not provisioned, `iss`/`aud` mismatch, or
a replayed `jti`. Blank form → wrong slug, unpublished form, or wrong base URL.

---

## Project layout

```
pages/            forms, portal, examples playgrounds + the SSO token API route,
                  and the Secure Embed page + its data API route
components/        layout, primitives (Button/Card/CodeBlock/…), playground, forms, portal
lib/              env, hooks (useFormEmbed, usePortalEmbed, useFormsScript), snippet builders
examples/          standalone copy-paste reference files (rendered on /examples)
tests/             the Secure Embed token checks
```

## SDK dependency

The portal SDK is published on npm — [`@journeybee/embed`](https://www.npmjs.com/package/@journeybee/embed).
This repo pins it in `package.json` (`"@journeybee/embed": "^0.1.0"`), so a plain
`pnpm install` pulls it from the registry. Use the same package in your own app.

## Scripts

```bash
pnpm dev         # dev server on :3000
pnpm build       # production build
pnpm typecheck   # tsc --noEmit
pnpm lint        # next lint
pnpm test:secure-embed   # the Secure Embed token checks
```
