import type { ReactNode } from "react";

import { Badge } from "@/components/primitives/Badge";

export const Field = ({
  label,
  hint,
  error,
  tone,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** optional public/secret marker */
  tone?: "public" | "secret";
  children: ReactNode;
}) => (
  <label className="block space-y-1.5">
    <span className="flex items-center gap-2 text-xs font-medium text-zinc-700">
      {label}
      {tone && <Badge tone={tone}>{tone}</Badge>}
    </span>
    {children}
    {error ? (
      <span className="block text-xs text-rose-600">{error}</span>
    ) : hint ? (
      <span className="block text-xs text-zinc-400">{hint}</span>
    ) : null}
  </label>
);
