import type { PortalState } from "@/lib/types";
import { json, pruneEmpty } from "@/lib/format";

/** React portal embed. Fetches a backend-minted SSO token before mounting. */
export const buildPortalReactSnippet = (s: PortalState): string => {
  const init = pruneEmpty({ locale: s.locale, theme: s.theme });
  const hasInit = Object.keys(init).length > 0;
  const initLine = hasInit ? `\n      init: ${json(init, 2)},` : "";
  const titleLine = s.title ? `\n      title: ${JSON.stringify(s.title)},` : "";

  return `import { createPortalEmbed, type PortalEmbed } from "@journeybee/embed";
import { useEffect, useRef } from "react";

// Your backend mints the SSO token (never the browser) — the user is signed in
// with no second login. See the Backend (mint) tab for the token endpoint.
export function PartnerPortal() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let embed: PortalEmbed | undefined;
    let cancelled = false;

    void fetch("/api/portal-embed-token", { method: "POST" })
      .then((r) => r.text())
      .then((token) => {
        if (cancelled || !ref.current) return;
        embed = createPortalEmbed({
          target: ref.current,
          portalHost: "${s.portalHost || "portals.journeybee.io"}",
          company: "${s.company || "your-company-id"}",
          token,${initLine}${titleLine}
        });
        embed.on("portal:navigate", (m) => console.log("navigate", m.path));
      });

    return () => {
      cancelled = true;
      embed?.destroy();
    };
  }, []);

  return <div ref={ref} />;
}`;
};
