# Journeybee Embed Examples

A live **playground** and copy-paste **examples** for embedding Journeybee on your
own website. There are two things you can embed:

- **Lead forms** — a one-line `<script>` SDK that renders a Journeybee
  lead-capture form anywhere. No package install.
- **Partner portal** — the [`@journeybee/embed`](https://www.npmjs.com/package/@journeybee/embed)
  SDK that embeds the partner portal in an iframe with a secure postMessage
  bridge. Your backend mints a short-lived SSO token, so the user is signed in
  with no second login.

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
pnpm tunnel       # = ngrok http 3000  → an https://<random>.ngrok-free.app URL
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
pages/            forms, portal, examples playgrounds + the SSO token API route
components/        layout, primitives (Button/Card/CodeBlock/…), playground, forms, portal
lib/              env, hooks (useFormEmbed, usePortalEmbed, useFormsScript), snippet builders
examples/          standalone copy-paste reference files (rendered on /examples)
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
```
