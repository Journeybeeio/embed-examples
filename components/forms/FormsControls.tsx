import { useState } from "react";

import { Button } from "@/components/primitives/Button";
import { Card, CardHeader } from "@/components/primitives/Card";
import { Field } from "@/components/primitives/Field";
import { JsonEditor } from "@/components/primitives/JsonEditor";
import { KeyValueEditor } from "@/components/primitives/KeyValueEditor";
import { Select } from "@/components/primitives/Select";
import { TextInput } from "@/components/primitives/TextInput";
import { Toggle } from "@/components/primitives/Toggle";
import { StyleControls } from "@/components/forms/StyleControls";
import {
  parseCustomization,
  type FormCustomization,
} from "@/lib/customizationSchema";
import { isUuid } from "@/lib/format";
import type { FormsState } from "@/lib/types";

interface Props {
  state: FormsState;
  patch: (p: Partial<FormsState>) => void;
  onRemount: () => void;
}

const ABSOLUTE_ORIGIN = /^https?:\/\/[^/]+/i;

export const FormsControls = ({ state, patch, onRemount }: Props) => {
  const [customizationError, setCustomizationError] = useState<string>();
  // Local draft so typing the URL doesn't re-fire the loader on every keystroke
  // (partial values like "http" would resolve relative and 404). Commit on blur.
  const [baseUrlDraft, setBaseUrlDraft] = useState(state.formsBaseUrl);
  const baseUrlValid = ABSOLUTE_ORIGIN.test(baseUrlDraft.trim());
  const commitBaseUrl = () => {
    if (baseUrlValid) patch({ formsBaseUrl: baseUrlDraft.trim() });
  };

  const onCustomizationChange = (raw: string) => {
    const result = parseCustomization(raw);
    if (result.ok) {
      setCustomizationError(undefined);
      patch({ customizationRaw: raw, customization: result.value });
    } else {
      setCustomizationError(result.error);
      patch({ customizationRaw: raw }); // keep last valid `customization`
    }
  };

  // Style panel → keep the object, JSON text, and snippet in lockstep.
  const onStyleChange = (next: FormCustomization) => {
    setCustomizationError(undefined);
    patch({
      customization: next,
      customizationRaw: JSON.stringify(next, null, 2),
    });
  };

  const uuidWarning =
    state.formUuid && !isUuid(state.formUuid)
      ? "Doesn't look like a UUID — double-check the form id."
      : undefined;

  return (
    <Card padding="none">
      <CardHeader
        title="Form configuration"
        description="Your own values — everything here is public and safe to ship."
      />
      <div className="space-y-4 p-5">
        <Field
          label="Form UUID"
          tone="public"
          error={uuidWarning}
          hint="From your published form's embed settings."
        >
          <TextInput
            value={state.formUuid}
            invalid={Boolean(uuidWarning)}
            placeholder="e4200fa1-c96d-4147-98fb-8e02e84b2d99"
            onChange={(e) => patch({ formUuid: e.target.value.trim() })}
            className="font-mono"
          />
        </Field>

        <Field
          label="Company slug (optional)"
          tone="public"
          hint="Just the vanity segment of the form URL — the form resolves by its UUID, so this is cosmetic. Defaults to “journeybee”."
        >
          <TextInput
            value={state.companyName}
            placeholder="journeybee"
            onChange={(e) => patch({ companyName: e.target.value.trim() })}
          />
        </Field>

        <Field
          label="Forms base URL"
          tone="public"
          hint="Defaults to production. Use http://localhost:4201 for local Journeybee dev. Applied on blur."
          error={
            baseUrlDraft && !baseUrlValid
              ? "Enter a full URL, e.g. https://forms.journeybee.io"
              : undefined
          }
        >
          <TextInput
            value={baseUrlDraft}
            invalid={Boolean(baseUrlDraft) && !baseUrlValid}
            onChange={(e) => setBaseUrlDraft(e.target.value)}
            onBlur={commitBaseUrl}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitBaseUrl();
            }}
            className="font-mono"
          />
        </Field>

        <Field label="Prefill" hint="Sent as prefill_<key> query params.">
          <KeyValueEditor
            rows={state.prefill}
            onChange={(prefill) => patch({ prefill })}
            keyPlaceholder="email"
            valuePlaceholder="jane@acme.com"
          />
        </Field>

        <Field
          label="Styling"
          hint="Toggles write the customization the form actually applies — colours, padding, sizes, radius."
        >
          <StyleControls value={state.customization} onChange={onStyleChange} />
        </Field>

        <Field
          label="Customization (raw JSON)"
          hint="Advanced — edit directly. Validated against the same schema the forms server enforces; this is exactly what ships in the snippet."
        >
          <JsonEditor
            value={state.customizationRaw}
            onChange={onCustomizationChange}
            error={customizationError}
            rows={8}
          />
        </Field>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-700">
            Debug logging
          </span>
          <Toggle
            checked={state.debug}
            onChange={(debug) => patch({ debug })}
            label="Toggle debug"
          />
        </div>

        <Field label="Render mode">
          <Select
            value={state.renderMode}
            onChange={(e) =>
              patch({ renderMode: e.target.value as FormsState["renderMode"] })
            }
          >
            <option value="inline">Inline</option>
            <option value="modal">Modal (open in overlay)</option>
          </Select>
        </Field>

        <Button onClick={onRemount} className="w-full">
          Re-mount form
        </Button>
      </div>
    </Card>
  );
};
