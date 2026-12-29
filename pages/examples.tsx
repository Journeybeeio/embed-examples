import { promises as fs } from "node:fs";
import path from "node:path";

import type { GetStaticProps } from "next";
import Head from "next/head";
import { useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { CodeBlock } from "@/components/primitives/CodeBlock";
import { Tabs } from "@/components/primitives/Tabs";

interface Example {
  id: string;
  label: string;
  file: string;
  lang: string;
  description: string;
  code: string;
}

const FILES: Omit<Example, "code">[] = [
  {
    id: "forms-html",
    label: "Form · HTML",
    file: "forms-vanilla.html",
    lang: "html",
    description:
      "Lead form via the one-line script loader — no package, no build. Drop it on any page; the form is public and resolves by its UUID.",
  },
  {
    id: "forms-react",
    label: "Form · React",
    file: "forms-react.tsx",
    lang: "tsx",
    description:
      "Lead form in React — load the loader script once, init on mount, and tear it down on unmount so you never leak a duplicate iframe.",
  },
  {
    id: "portal-html",
    label: "Portal · HTML",
    file: "portal-vanilla.html",
    lang: "html",
    description:
      "Partner portal via the @journeybee/embed SDK + a backend-minted SSO token. Must be served over HTTPS from an origin in your embed allowlist. Renders the partner's real portal — no slug/route to choose.",
  },
  {
    id: "portal-react",
    label: "Portal · React",
    file: "portal-react.tsx",
    lang: "tsx",
    description:
      "Partner portal in React — fetch a token from your backend, mount the embed, and clean up on unmount. The portal decides what to show (single partnership → straight in, several → picker).",
  },
  {
    id: "backend",
    label: "Portal · Backend mint",
    file: "backend-mint-token.ts",
    lang: "ts",
    description:
      "Backend ONLY: mint the short-lived SSO token (iss = aud = your public company id, exp ≤ 120s, single-use jti). The signing secret never touches the browser.",
  },
  {
    id: "secure-embed-backend",
    label: "Secure Embed · Backend",
    file: "secure-embed-backend.ts",
    lang: "ts",
    description:
      "Backend ONLY: check the token a Secure Embed room block adds to your page's link, using Journeybee's public keys. Show nothing until it passes. There is no shared secret.",
  },
  {
    id: "secure-embed-frontend",
    label: "Secure Embed · Page",
    file: "secure-embed-frontend.ts",
    lang: "ts",
    description:
      "The browser side of your Secure Embed page: keep the token in memory, send it with each data request, and ask the portal for a new one before it runs out.",
  },
];

export default function ExamplesPage({ examples }: { examples: Example[] }) {
  const [active, setActive] = useState(examples[0]?.id ?? "");
  const current = examples.find((e) => e.id === active) ?? examples[0];

  return (
    <AppShell>
      <Head>
        <title>Examples · Journeybee Embed Examples</title>
      </Head>
      <PageHeader
        title="Reference snippets"
        description="Standalone, copy-paste files — shown live from this repo's /examples folder. Forms embed with a one-line script (public); the partner portal uses the @journeybee/embed SDK with a backend-minted SSO token."
      />
      <div className="max-w-3xl">
        <Tabs items={examples} active={active} onChange={setActive} />
        <div className="mt-4 space-y-2">
          {current?.description && (
            <p className="text-sm text-zinc-600">{current.description}</p>
          )}
          <p className="font-mono text-xs text-zinc-400">
            examples/{current?.file}
          </p>
          {current && <CodeBlock lang={current.lang} code={current.code} />}
        </div>
      </div>
    </AppShell>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  const dir = path.join(process.cwd(), "examples");
  const examples: Example[] = await Promise.all(
    FILES.map(async (f) => ({
      ...f,
      code: await fs.readFile(path.join(dir, f.file), "utf8"),
    })),
  );
  return { props: { examples } };
};
