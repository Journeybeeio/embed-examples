import { Callout } from "@/components/primitives/Callout";

export const EmbedSecretWarning = () => (
  <Callout tone="danger" title="The signing key is a server secret">
    <ul className="list-disc space-y-1 pl-4">
      <li>
        This playground mints the token in <code>/api/portal-embed-token</code>,
        which reads <code>JOURNEYBEE_EMBED_SECRET</code> from{" "}
        <code>.env.local</code> — never from the browser.
      </li>
      <li>
        Never put a <code>jb_embed_…</code> key in client code. Anyone with it
        can mint a token for any user and impersonate them.
      </li>
      <li>
        In production, derive the token’s subject from your own authenticated
        session — don’t trust a value from the page.
      </li>
    </ul>
  </Callout>
);
