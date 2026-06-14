// Portal embed (SSO token handoff) in React. Your backend mints a
// short-lived token for the already-authenticated user (see backend-mint-token.ts);
// the iframe exchanges it for a session — no second login, no popup.

import { createPortalEmbed, type PortalEmbed } from "@journeybee/embed";
import { useEffect, useRef } from "react";

export function PartnerPortal() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let embed: PortalEmbed | undefined;
    let cancelled = false;

    // Fetch a token from YOUR backend (it mints one server-side, never the browser).
    void fetch("/api/portal-embed-token", { method: "POST" })
      .then((r) => r.text())
      .then((token) => {
        if (cancelled || !containerRef.current) return;
        embed = createPortalEmbed({
          target: containerRef.current,
          portalHost: "portals.journeybee.io", // or your custom domain
          company: "YOUR_COMPANY_ID", // public company id — Portal Settings → Embedded Portal
          token,
        });
        embed.on("portal:navigate", (msg) => {
          // e.g. mirror into your router / analytics
          console.log("portal navigated:", msg.path);
        });
      });

    return () => {
      cancelled = true;
      embed?.destroy();
    };
  }, []);

  return <div ref={containerRef} />;
}
