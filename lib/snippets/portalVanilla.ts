import type { PortalState } from "@/lib/types";
import { json, pruneEmpty } from "@/lib/format";

/** Plain HTML + ESM portal embed. Must be served over HTTPS. */
export const buildPortalVanillaSnippet = (s: PortalState): string => {
  const init = pruneEmpty({ locale: s.locale, theme: s.theme });
  const initLine =
    Object.keys(init).length > 0 ? `\n        init: ${json(init, 2)},` : "";

  return `<!doctype html>
<!--
  Serve over HTTPS from an allowlisted embed domain. file:// or http://localhost
  will NOT work — the portal session cookie is SameSite=None; Secure.
  Your backend mints the SSO token (see the Backend tab); never mint it here.
-->
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Partner portal</title>
  </head>
  <body>
    <div id="portal"></div>

    <script type="module">
      import { createPortalEmbed } from "@journeybee/embed";

      // Fetch a short-lived SSO token from YOUR backend (it mints one for the
      // already-authenticated user), then embed — no second login.
      const token = await fetch("/api/portal-embed-token", { method: "POST" }).then((r) => r.text());

      const embed = createPortalEmbed({
        target: "#portal",
        portalHost: "${s.portalHost || "portals.journeybee.io"}",
        company: "${s.company || "your-company-id"}",
        token,${initLine}
      });

      embed.on("portal:navigate", (msg) => console.log("navigate:", msg.path));
      // embed.signOut();  // clear the portal session
      // embed.destroy();  // remove the iframe + listeners
    </script>
  </body>
</html>`;
};
