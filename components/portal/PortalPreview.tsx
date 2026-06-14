import { forwardRef } from "react";

import { Callout } from "@/components/primitives/Callout";
import { PreviewFrame } from "@/components/playground/PreviewFrame";

type Status = "idle" | "loading" | "ready" | "error";

export const PortalPreview = forwardRef<
  HTMLDivElement,
  { status: Status; insecureHost: boolean }
>(({ status, insecureHost }, ref) => (
  <PreviewFrame
    ref={ref}
    title="Portal preview"
    status={status}
    minHeight={420}
    // The portal embed fills its container (autoResize: false), so give the
    // mount area a definite height for the 100%-height iframe to fill.
    mountClassName="h-[78vh]"
    banner={
      <div className="space-y-2 px-4 pt-3">
        {insecureHost && (
          <Callout tone="warning" title="This page isn’t served over HTTPS">
            The portal session cookie is <code>SameSite=None; Secure</code>, so
            it won’t be set here. Run the playground behind an HTTPS tunnel
            (e.g. <code>cloudflared</code> / <code>ngrok</code>) and open it via
            the <code>https://</code> URL.
          </Callout>
        )}
        <Callout tone="info" title="What renders here">
          After the token is exchanged, the iframe loads the partner&apos;s{" "}
          <strong>real portal</strong> — one partnership lands straight in it,
          several show the picker. The embed only authorises the host and signs
          the user in; the portal decides what to show.
        </Callout>
      </div>
    }
  />
));
PortalPreview.displayName = "PortalPreview";
