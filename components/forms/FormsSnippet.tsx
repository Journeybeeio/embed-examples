import { useState } from "react";

import { CodeBlock } from "@/components/primitives/CodeBlock";
import { Tabs } from "@/components/primitives/Tabs";
import { buildFormsHtmlSnippet } from "@/lib/snippets/formsHtml";
import { buildFormsReactSnippet } from "@/lib/snippets/formsReact";
import type { FormsState } from "@/lib/types";

export const FormsSnippet = ({ state }: { state: FormsState }) => {
  const [tab, setTab] = useState("html");

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-card">
      <div className="border-b border-zinc-100 px-4 pt-2">
        <Tabs
          size="sm"
          active={tab}
          onChange={setTab}
          items={[
            { id: "html", label: "HTML" },
            { id: "react", label: "React" },
          ]}
        />
      </div>
      <div className="p-4">
        {tab === "html" ? (
          <CodeBlock lang="html" code={buildFormsHtmlSnippet(state)} />
        ) : (
          <CodeBlock lang="tsx" code={buildFormsReactSnippet(state)} />
        )}
      </div>
    </section>
  );
};
