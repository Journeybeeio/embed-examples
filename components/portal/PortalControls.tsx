import { Button } from "@/components/primitives/Button";
import { Card, CardHeader } from "@/components/primitives/Card";
import { Field } from "@/components/primitives/Field";
import { TextInput } from "@/components/primitives/TextInput";
import { EmbedSecretWarning } from "@/components/portal/EmbedSecretWarning";
import type { PortalState } from "@/lib/types";

interface Props {
  state: PortalState;
  patch: (p: Partial<PortalState>) => void;
  onMount: () => void;
  onSignOut: () => void;
  onDestroy: () => void;
}

export const PortalControls = ({
  state,
  patch,
  onMount,
  onSignOut,
  onDestroy,
}: Props) => (
  <div className="space-y-5">
    <Card padding="none">
      <CardHeader
        title="Portal configuration"
        description="Embedding signs the user in with a backend-minted SSO token — no second login."
      />
      <div className="space-y-4 p-5">
        <Field
          label="Portal host"
          tone="public"
          hint="Where the portal is served (https assumed). e.g. portals.journeybee.io or your custom domain."
        >
          <TextInput
            value={state.portalHost}
            placeholder="portals.journeybee.io"
            onChange={(e) => patch({ portalHost: e.target.value.trim() })}
            className="font-mono"
          />
        </Field>

        <Field
          label="Company id"
          tone="public"
          hint="Your portal's public company id (Portal Settings → Embedded Portal). Identifies the tenant — no custom domain required."
        >
          <TextInput
            value={state.company}
            placeholder="00000000-0000-0000-0000-000000000000"
            onChange={(e) => patch({ company: e.target.value.trim() })}
            className="font-mono"
          />
        </Field>

        <EmbedSecretWarning />

        <Field
          label="Subject (sub)"
          tone="secret"
          hint="The user to sign in. In production this comes from your authenticated session — never the client."
        >
          <TextInput
            value={state.subject}
            placeholder="jane@acme.com"
            onChange={(e) => patch({ subject: e.target.value.trim() })}
          />
        </Field>

        <Field
          label="Partnership UUID (optional)"
          hint="Required only to JIT-provision a brand-new user."
        >
          <TextInput
            value={state.partnershipUuid}
            placeholder="(optional)"
            onChange={(e) => patch({ partnershipUuid: e.target.value.trim() })}
            className="font-mono"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="init.locale">
            <TextInput
              value={state.locale}
              placeholder="en"
              onChange={(e) => patch({ locale: e.target.value.trim() })}
            />
          </Field>
          <Field label="init.theme">
            <TextInput
              value={state.theme}
              placeholder="light"
              onChange={(e) => patch({ theme: e.target.value.trim() })}
            />
          </Field>
        </div>

        <Field label="iframe title" hint="For accessibility.">
          <TextInput
            value={state.title}
            placeholder="Partner Portal"
            onChange={(e) => patch({ title: e.target.value })}
          />
        </Field>

        <div className="space-y-2 pt-1">
          <Button onClick={onMount} className="w-full">
            Mount portal
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={onSignOut}>
              Sign out
            </Button>
            <Button variant="outline" size="sm" onClick={onDestroy}>
              Destroy
            </Button>
          </div>
        </div>
      </div>
    </Card>
  </div>
);
