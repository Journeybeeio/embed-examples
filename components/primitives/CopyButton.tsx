import { useCallback, useState } from "react";

import { cn } from "@/lib/format";

export const CopyButton = ({
  value,
  className,
}: {
  value: string;
  className?: string;
}) => {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable (e.g. non-secure context) — no-op */
    }
  }, [value]);

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "rounded-md border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-white/20",
        className,
      )}
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
};
