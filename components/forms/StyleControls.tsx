import type { ReactNode } from "react";

import { Select } from "@/components/primitives/Select";
import { cn } from "@/lib/format";
import type { FormCustomization } from "@/lib/customizationSchema";

// A visual editor for the bits of `FormCustomization` the forms package
// actually honours: colours, padding/gap, font family/size/weight, input
// corner radius, and max width. Every change emits a fresh customization
// object; the parent keeps the JSON + snippet in sync.

interface Props {
  value: FormCustomization;
  onChange: (next: FormCustomization) => void;
}

// ── immutable nested set + empty-object pruning ──────────────────────────────
type Nested = Record<string, unknown>;

const prune = (obj: Nested): Nested => {
  for (const key of Object.keys(obj)) {
    const v = obj[key];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      prune(v as Nested);
      if (Object.keys(v as Nested).length === 0) delete obj[key];
    }
  }
  return obj;
};

const FONT_FAMILIES: { label: string; value: string }[] = [
  { label: "Default", value: "" },
  { label: "System", value: "system-ui, sans-serif" },
  { label: "Geist", value: "'Geist Sans', sans-serif" },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Georgia (serif)", value: "Georgia, serif" },
  { label: "Mono", value: "'Courier New', monospace" },
];

const PRESETS: { label: string; value: FormCustomization }[] = [
  { label: "Reset", value: {} },
  {
    label: "Branded",
    value: {
      theme: {
        colors: { primary: "#4f46e5" },
        spacing: { padding: "24px", gap: "16px" },
        borders: { radius: "md" },
        layout: { maxWidth: "480px" },
      },
    },
  },
  {
    label: "Rounded",
    value: {
      theme: {
        colors: { primary: "#0ea5e9", background: "#f8fafc" },
        spacing: { padding: "28px", gap: "18px" },
        borders: { radius: "lg" },
        layout: { maxWidth: "440px" },
      },
    },
  },
  {
    label: "Compact",
    value: {
      theme: {
        colors: { primary: "#111827" },
        spacing: { padding: "12px", gap: "8px" },
        typography: { fontSize: { base: "14px" } },
        borders: { radius: "sm" },
      },
    },
  },
];

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-xs font-medium text-zinc-600">{label}</span>
    <div className="flex items-center gap-2">{children}</div>
  </div>
);

const ColorField = ({
  value,
  onChange,
}: {
  value?: string;
  onChange: (next?: string) => void;
}) => (
  <>
    <input
      type="color"
      value={value && value.startsWith("#") ? value : "#4f46e5"}
      onChange={(e) => onChange(e.target.value)}
      className="h-7 w-7 cursor-pointer rounded border border-zinc-300 bg-white p-0.5"
    />
    <span className="w-16 font-mono text-[11px] text-zinc-500">
      {value ?? "unset"}
    </span>
    <button
      type="button"
      onClick={() => onChange(undefined)}
      disabled={!value}
      className="text-xs text-zinc-400 hover:text-rose-600 disabled:opacity-30"
      aria-label="Clear"
    >
      ✕
    </button>
  </>
);

const RangePx = ({
  value,
  min,
  max,
  fallback,
  onChange,
}: {
  value?: string;
  min: number;
  max: number;
  fallback: number;
  onChange: (next?: string) => void;
}) => {
  const num = value ? parseInt(value, 10) : fallback;
  return (
    <>
      <input
        type="range"
        min={min}
        max={max}
        value={Number.isFinite(num) ? num : fallback}
        onChange={(e) => onChange(`${e.target.value}px`)}
        className="w-28 accent-brand-600"
      />
      <span className="w-12 text-right font-mono text-[11px] text-zinc-500">
        {value ?? "unset"}
      </span>
      <button
        type="button"
        onClick={() => onChange(undefined)}
        disabled={!value}
        className="text-xs text-zinc-400 hover:text-rose-600 disabled:opacity-30"
        aria-label="Clear"
      >
        ✕
      </button>
    </>
  );
};

export const StyleControls = ({ value, onChange }: Props) => {
  const set = (path: string[], next: string | undefined) => {
    const clone = JSON.parse(JSON.stringify(value ?? {})) as Nested;
    let cur = clone;
    for (let i = 0; i < path.length - 1; i++) {
      if (!cur[path[i]] || typeof cur[path[i]] !== "object") cur[path[i]] = {};
      cur = cur[path[i]] as Nested;
    }
    const last = path[path.length - 1];
    if (next === undefined || next === "") delete cur[last];
    else cur[last] = next;
    onChange(prune(clone) as FormCustomization);
  };

  const theme = value.theme ?? {};
  const colors = theme.colors ?? {};

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange(p.value)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
              p.label === "Reset"
                ? "border-zinc-300 text-zinc-500 hover:bg-zinc-100"
                : "border-brand-200 bg-white text-brand-700 hover:bg-brand-50",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
          Colours
        </p>
        <Row label="Primary">
          <ColorField value={colors.primary} onChange={(v) => set(["theme", "colors", "primary"], v)} />
        </Row>
        <Row label="Background">
          <ColorField value={colors.background} onChange={(v) => set(["theme", "colors", "background"], v)} />
        </Row>
        <Row label="Text">
          <ColorField value={colors.text} onChange={(v) => set(["theme", "colors", "text"], v)} />
        </Row>
      </div>

      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
          Spacing
        </p>
        <Row label="Padding">
          <RangePx value={theme.spacing?.padding} min={0} max={48} fallback={24} onChange={(v) => set(["theme", "spacing", "padding"], v)} />
        </Row>
        <Row label="Gap">
          <RangePx value={theme.spacing?.gap} min={0} max={40} fallback={16} onChange={(v) => set(["theme", "spacing", "gap"], v)} />
        </Row>
      </div>

      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
          Typography
        </p>
        <Row label="Font">
          <Select
            value={theme.typography?.fontFamily ?? ""}
            onChange={(e) => set(["theme", "typography", "fontFamily"], e.target.value)}
            className="h-8 w-40 py-1 text-xs"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        </Row>
        <Row label="Base size">
          <RangePx value={theme.typography?.fontSize?.base} min={12} max={22} fallback={16} onChange={(v) => set(["theme", "typography", "fontSize", "base"], v)} />
        </Row>
        <Row label="Weight">
          <Select
            value={theme.typography?.fontWeight ?? ""}
            onChange={(e) => set(["theme", "typography", "fontWeight"], e.target.value)}
            className="h-8 w-40 py-1 text-xs"
          >
            <option value="">Default</option>
            <option value="normal">Normal</option>
            <option value="medium">Medium</option>
            <option value="semibold">Semibold</option>
            <option value="bold">Bold</option>
          </Select>
        </Row>
      </div>

      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
          Shape & width
        </p>
        <Row label="Corner radius">
          <Select
            value={typeof theme.borders?.radius === "string" ? theme.borders.radius : ""}
            onChange={(e) => set(["theme", "borders", "radius"], e.target.value)}
            className="h-8 w-40 py-1 text-xs"
          >
            <option value="">Default</option>
            <option value="none">None</option>
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
            <option value="full">Full</option>
          </Select>
        </Row>
        <Row label="Max width">
          <RangePx value={theme.layout?.maxWidth} min={320} max={720} fallback={480} onChange={(v) => set(["theme", "layout", "maxWidth"], v)} />
        </Row>
      </div>
    </div>
  );
};
