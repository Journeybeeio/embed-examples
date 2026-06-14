import { useState } from "react";

import { CodeBlock } from "@/components/primitives/CodeBlock";
import { Tabs } from "@/components/primitives/Tabs";
import { buildPortalBackendSnippet } from "@/lib/snippets/portalBackend";
import { buildPortalReactSnippet } from "@/lib/snippets/portalReact";
import { buildPortalVanillaSnippet } from "@/lib/snippets/portalVanilla";
import type { PortalState } from "@/lib/types";

export const PortalSnippet = ({ state }: { state: PortalState }) => {
  const [tab, setTab] = useState("react");

  const items = [
    { id: "react", label: "React" },
    { id: "vanilla", label: "Vanilla" },
    { id: "backend", label: "Backend (mint)" },
  ];

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-card">
      <div className="border-b border-zinc-100 px-4 pt-2">
        <Tabs size="sm" active={tab} onChange={setTab} items={items} />
      </div>
      <div className="p-4">
        {tab === "react" && (
          <CodeBlock lang="tsx" code={buildPortalReactSnippet(state)} />
        )}
        {tab === "vanilla" && (
          <CodeBlock lang="html" code={buildPortalVanillaSnippet(state)} />
        )}
        {tab === "backend" && (
          <CodeBlock lang="ts" code={buildPortalBackendSnippet(state)} />
        )}
      </div>
    </section>
  );
};
