import Head from "next/head";
import { useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/primitives/Badge";
import { EventLog } from "@/components/playground/EventLog";
import { PlaygroundLayout } from "@/components/playground/PlaygroundLayout";
import { FormsControls } from "@/components/forms/FormsControls";
import { FormsPreview } from "@/components/forms/FormsPreview";
import { FormsSnippet } from "@/components/forms/FormsSnippet";
import { parseCustomization } from "@/lib/customizationSchema";
import { FORMS_BASE_URL } from "@/lib/env";
import { useEventLog } from "@/lib/useEventLog";
import { useFormsScript } from "@/lib/useFormsScript";
import type { FormsState } from "@/lib/types";

const DEFAULT_CUSTOMIZATION = `{
  "theme": {
    "colors": { "primary": "#4f46e5" },
    "spacing": { "padding": "24px", "gap": "16px" }
  },
  "layout": { "showBranding": true }
}`;

const parsedDefault = parseCustomization(DEFAULT_CUSTOMIZATION);

const initialState: FormsState = {
  formsBaseUrl: FORMS_BASE_URL,
  formUuid: "",
  companyName: "",
  prefill: [{ key: "email", value: "" }],
  customization: parsedDefault.ok ? parsedDefault.value : {},
  customizationRaw: DEFAULT_CUSTOMIZATION,
  debug: true,
  renderMode: "inline",
};

export default function FormsPage() {
  const [state, setState] = useState<FormsState>(initialState);
  const [mountNonce, setMountNonce] = useState(0);
  const { entries, log, clear } = useEventLog();
  const scriptStatus = useFormsScript(state.formsBaseUrl);

  const patch = (p: Partial<FormsState>) =>
    setState((prev) => ({ ...prev, ...p }));

  return (
    <AppShell>
      <Head>
        <title>Forms · Journeybee Embed Examples</title>
      </Head>
      <PageHeader
        title="Lead form embedding"
        badge={<Badge tone="brand">script SDK</Badge>}
        description="Drop a Journeybee lead form on any site with a single script tag. Paste your form's details, watch it render live, and copy the exact snippet."
      />
      <PlaygroundLayout
        controls={
          <FormsControls
            state={state}
            patch={patch}
            onRemount={() => setMountNonce((n) => n + 1)}
          />
        }
        preview={
          <FormsPreview
            key={mountNonce}
            state={state}
            scriptStatus={scriptStatus}
            log={log}
          />
        }
        snippet={<FormsSnippet state={state} />}
        log={<EventLog entries={entries} onClear={clear} />}
      />
    </AppShell>
  );
}
