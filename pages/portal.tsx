import Head from "next/head";
import { useCallback, useEffect, useRef, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/primitives/Badge";
import { EventLog } from "@/components/playground/EventLog";
import { PlaygroundLayout } from "@/components/playground/PlaygroundLayout";
import { PortalControls } from "@/components/portal/PortalControls";
import { PortalPreview } from "@/components/portal/PortalPreview";
import { PortalSnippet } from "@/components/portal/PortalSnippet";
import { PORTAL_HOST } from "@/lib/env";
import { useEventLog } from "@/lib/useEventLog";
import { usePortalEmbed } from "@/lib/usePortalEmbed";
import type { LogFn, LogLevel, PortalState } from "@/lib/types";

const initialState: PortalState = {
  portalHost: PORTAL_HOST,
  company: "",
  subject: "",
  partnershipUuid: "",
  locale: "",
  theme: "",
  title: "",
};

type Status = "idle" | "loading" | "ready" | "error";

export default function PortalPage() {
  const [state, setState] = useState<PortalState>(initialState);
  const [mountId, setMountId] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [insecureHost, setInsecureHost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { entries, log, clear } = useEventLog();

  useEffect(() => {
    setInsecureHost(window.location.protocol !== "https:");
  }, []);

  // Drive the preview status chip off the event stream.
  const trackedLog = useCallback<LogFn>(
    (level: LogLevel, type: string, payload?: unknown) => {
      log(level, type, payload);
      if (type === "portal:ready") setStatus("ready");
      else if (type === "mint:error") setStatus("error");
      else if (type === "destroyed") setStatus("idle");
    },
    [log],
  );

  const { signOut, destroy } = usePortalEmbed({
    containerRef,
    state,
    mountId,
    log: trackedLog,
  });

  const patch = (p: Partial<PortalState>) =>
    setState((prev) => ({ ...prev, ...p }));

  const onMount = () => {
    setStatus("loading");
    setMountId((n) => n + 1);
  };

  return (
    <AppShell>
      <Head>
        <title>Portal · Journeybee Embed Examples</title>
      </Head>
      <PageHeader
        title="Partner portal embedding"
        badge={<Badge tone="brand">@journeybee/embed</Badge>}
        description="Embed the partner portal in an iframe with a secure postMessage bridge. Your backend mints a short-lived SSO token, so the user is signed in with no second login."
      />
      <PlaygroundLayout
        controls={
          <PortalControls
            state={state}
            patch={patch}
            onMount={onMount}
            onSignOut={signOut}
            onDestroy={destroy}
          />
        }
        preview={
          <PortalPreview
            ref={containerRef}
            status={status}
            insecureHost={insecureHost}
          />
        }
        snippet={<PortalSnippet state={state} />}
        log={<EventLog entries={entries} onClear={clear} />}
      />
    </AppShell>
  );
}
