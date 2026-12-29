import type { GetServerSideProps } from "next";
import Head from "next/head";
import { useCallback, useEffect, useRef, useState } from "react";

import { Badge } from "@/components/primitives/Badge";
import { Button } from "@/components/primitives/Button";
import { Callout } from "@/components/primitives/Callout";
import { Card, CardHeader } from "@/components/primitives/Card";
import {
  createSecureEmbedSession,
  takeTokenFromUrl,
} from "@/examples/secure-embed-frontend";
import { getSecureEmbed, setSecureEmbedHeaders } from "@/lib/secureEmbed";
import type { SecureEmbedData } from "@/lib/secureEmbedSampleData";

// The page a Secure Embed block loads. It has no AppShell because it is what
// gets framed. The HTML holds no partner data: that comes from
// /api/secure-embed-data once the token has passed its checks.

interface Props {
  /** Empty when the settings are missing: the page then shows nothing. */
  frameOrigins: string[];
}

type View = SecureEmbedData | { status: "loading" } | { status: "unavailable" };

export default function SecureEmbedPage({ frameOrigins }: Props) {
  const [view, setView] = useState<View>({ status: "loading" });
  const sessionRef = useRef<ReturnType<typeof createSecureEmbedSession>>();
  // Undefined until read. Kept here because React runs effects twice in
  // development, and the link only holds the token the first time.
  const firstTokenRef = useRef<string | null>();
  const isUnavailableRef = useRef(false);
  const latestLoadRef = useRef(0);

  const load = useCallback(async () => {
    const session = sessionRef.current;
    const loadId = ++latestLoadRef.current;
    let next: View = { status: "unavailable" };
    try {
      const response = await session?.fetch("/api/secure-embed-data");
      if (response?.ok) next = (await response.json()) as SecureEmbedData;
    } catch {
      // Network error: same neutral message.
    }
    // Only the latest load decides what shows, so a slow failure can't replace it.
    if (sessionRef.current !== session || latestLoadRef.current !== loadId) return;
    isUnavailableRef.current = next.status === "unavailable";
    setView(next);
  }, []);

  useEffect(() => {
    if (firstTokenRef.current === undefined) {
      firstTokenRef.current = takeTokenFromUrl();
    }
    if (frameOrigins.length === 0) {
      setView({ status: "unavailable" });
      return;
    }
    const session = createSecureEmbedSession({
      frameOrigins,
      initialToken: firstTokenRef.current,
      onToken: () => {
        if (isUnavailableRef.current) void load();
      },
    });
    sessionRef.current = session;
    void load();
    return () => {
      session.destroy();
      sessionRef.current = undefined;
    };
  }, [frameOrigins, load]);

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-5">
      <Head>
        <title>Secure Embed example</title>
      </Head>

      {view.status === "loading" && (
        <p className="text-sm text-zinc-500">Loading…</p>
      )}

      {view.status === "unavailable" && (
        <Callout title="This page isn't available">
          Open it from your partner portal, or reload the portal and try again.
        </Callout>
      )}

      {view.status === "no_data" && (
        <Callout title="Nothing to show yet">
          There is no data for this partner.
        </Callout>
      )}

      {view.status === "preview" && (
        <Callout tone="warning" title="Preview">
          This is sample data. A partner sees their own data here.
        </Callout>
      )}

      {(view.status === "ok" || view.status === "preview") && (
        <Card padding="none">
          <CardHeader
            title={view.data.accountName}
            description="Orders"
            action={
              <Button variant="outline" size="sm" onClick={() => void load()}>
                Refresh
              </Button>
            }
          />
          <ul className="divide-y divide-zinc-100">
            {view.data.orders.map((order) => (
              <li
                key={order.reference}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <span className="text-zinc-900">{order.product}</span>
                <span className="flex items-center gap-3">
                  <span className="font-mono text-xs text-zinc-400">
                    {order.reference}
                  </span>
                  <Badge>{order.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({
  query,
  res,
}) => {
  const frameOrigins = getSecureEmbed()?.config.frameOrigins ?? [];
  setSecureEmbedHeaders(res, frameOrigins);
  // Next.js copies the query into the page's HTML. Keep the token out of it.
  delete query.jb_token;
  return { props: { frameOrigins } };
};
