import type { PortalEmbed } from "@journeybee/embed";
import { useCallback, useEffect, useRef, type RefObject } from "react";

import type { LogFn, LogLevel, PortalState } from "@/lib/types";
import { pruneEmpty } from "@/lib/format";

interface Params {
  containerRef: RefObject<HTMLElement>;
  state: PortalState;
  /** Bumped each time the user clicks "Mount". 0 = not yet mounted. */
  mountId: number;
  log: LogFn;
}

const levelFor = (type: string): LogLevel => {
  if (type === "portal:ready" || type === "portal:authenticated") return "success";
  if (type === "portal:authRequired") return "warn";
  return "info";
};

const PORTAL_EVENTS = [
  "portal:ready",
  "portal:authRequired",
  "portal:authenticated",
  "portal:navigate",
] as const;

/**
 * Manage a `createPortalEmbed` instance. Re-mounting (Mount button → mountId++)
 * tears down the previous iframe + listeners and builds a fresh one from the
 * current props. It fetches a backend-minted SSO token from the local API route
 * BEFORE creating the embed; the token never touches client code beyond passing
 * the opaque string straight to the SDK.
 */
export const usePortalEmbed = ({ containerRef, state, mountId, log }: Params) => {
  const embedRef = useRef<PortalEmbed | undefined>(undefined);

  useEffect(() => {
    if (mountId === 0) return;
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    embedRef.current?.destroy();
    embedRef.current = undefined;
    el.innerHTML = "";

    const setup = async () => {
      // The host's backend mints the SSO token before the iframe mounts.
      // The token is opaque here — passed straight to the SDK, never decoded.
      log("info", "mint:request", { sub: state.subject });
      let token: string;
      try {
        const res = await fetch("/api/portal-embed-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sub: state.subject,
            company: state.company,
            partnershipUuid: state.partnershipUuid || undefined,
          }),
        });
        if (!res.ok) {
          const detail = await res.json().catch(() => ({}));
          log("error", "mint:error", detail);
          return;
        }
        token = await res.text();
        log("success", "mint:ok", { length: token.length });
      } catch (e) {
        log("error", "mint:error", { message: (e as Error).message });
        return;
      }

      if (cancelled || !containerRef.current) return;

      // The portal SDK is browser-only (it touches window/document), so it is
      // loaded lazily on the client — never imported during SSR.
      const { createPortalEmbed } = await import("@journeybee/embed");
      if (cancelled || !containerRef.current) return;

      const init = pruneEmpty({ locale: state.locale, theme: state.theme });
      const embed = createPortalEmbed({
        target: containerRef.current,
        portalHost: state.portalHost,
        company: state.company,
        token,
        init: Object.keys(init).length ? init : undefined,
        title: state.title || undefined,
        // The portal is a full app (viewport-height layouts) — fill the mount
        // area and let it scroll internally rather than auto-grow to content.
        autoResize: false,
      });
      embedRef.current = embed;

      for (const type of PORTAL_EVENTS) {
        embed.on(type, (msg) => log(levelFor(type), type, msg));
      }
      log("info", "mounted", { host: state.portalHost });
    };

    void setup();

    return () => {
      cancelled = true;
      embedRef.current?.destroy();
      embedRef.current = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mountId]);

  const signOut = useCallback(() => {
    embedRef.current?.signOut();
    log("info", "host:signOut");
  }, [log]);

  const destroy = useCallback(() => {
    embedRef.current?.destroy();
    embedRef.current = undefined;
    if (containerRef.current) containerRef.current.innerHTML = "";
    log("info", "destroyed");
  }, [containerRef, log]);

  return { signOut, destroy };
};
