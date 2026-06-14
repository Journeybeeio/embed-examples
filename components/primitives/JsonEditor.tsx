import { cn } from "@/lib/format";

export const JsonEditor = ({
  value,
  onChange,
  error,
  rows = 12,
}: {
  value: string;
  onChange: (next: string) => void;
  error?: string;
  rows?: number;
}) => (
  <div className="space-y-1.5">
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      spellCheck={false}
      className={cn(
        "scrollbar-thin w-full resize-y rounded-lg border bg-zinc-950 p-3 font-mono text-[12.5px] leading-relaxed text-zinc-100 focus:outline-none focus:ring-2",
        error
          ? "border-rose-500 focus:ring-rose-500"
          : "border-zinc-700 focus:ring-brand-500",
      )}
    />
    {error ? (
      <p className="font-mono text-xs text-rose-600">✘ {error}</p>
    ) : (
      <p className="text-xs text-emerald-600">✓ Valid customization</p>
    )}
  </div>
);
