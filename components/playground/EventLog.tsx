import { useState } from "react";

import { Button } from "@/components/primitives/Button";
import { cn } from "@/lib/format";
import type { LogEntry, LogLevel } from "@/lib/types";

const DOT: Record<LogLevel, string> = {
  info: "bg-brand-500",
  success: "bg-emerald-500",
  warn: "bg-amber-500",
  error: "bg-rose-500",
};

const Row = ({ entry }: { entry: LogEntry }) => {
  const [open, setOpen] = useState(false);
  const hasPayload =
    entry.payload !== undefined &&
    entry.payload !== null &&
    !(typeof entry.payload === "object" && Object.keys(entry.payload).length === 0);

  return (
    <li className="border-b border-zinc-100 last:border-0">
      <button
        type="button"
        disabled={!hasPayload}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center gap-2 px-3 py-1.5 text-left",
          hasPayload && "hover:bg-zinc-50",
        )}
      >
        <span className={cn("h-2 w-2 shrink-0 rounded-full", DOT[entry.level])} />
        <span className="font-mono text-[11px] tabular-nums text-zinc-400">
          {entry.ts}
        </span>
        <span className="font-mono text-xs text-zinc-800">{entry.type}</span>
        {hasPayload && (
          <span className="ml-auto text-[10px] text-zinc-400">
            {open ? "▼" : "▶"}
          </span>
        )}
      </button>
      {open && hasPayload && (
        <pre className="scrollbar-thin overflow-auto bg-zinc-950 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-200">
          {JSON.stringify(entry.payload, null, 2)}
        </pre>
      )}
    </li>
  );
};

export const EventLog = ({
  entries,
  onClear,
}: {
  entries: LogEntry[];
  onClear: () => void;
}) => (
  <section className="flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-card">
    <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2.5">
      <span className="text-sm font-medium text-zinc-800">Event log</span>
      <Button variant="ghost" size="sm" onClick={onClear}>
        Clear
      </Button>
    </div>
    {entries.length === 0 ? (
      <p className="px-4 py-8 text-center text-xs text-zinc-400">
        Events from the embed appear here — mount it to start.
      </p>
    ) : (
      <ul className="scrollbar-thin max-h-[420px] overflow-auto">
        {entries
          .slice()
          .reverse()
          .map((entry) => (
            <Row key={entry.id} entry={entry} />
          ))}
      </ul>
    )}
  </section>
);
