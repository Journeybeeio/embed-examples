import { useCallback, useRef, useState } from "react";

import type { LogEntry, LogLevel } from "@/lib/types";

const MAX_ENTRIES = 60;

/** Shared, bounded, append-only event log used by both embed hooks. */
export const useEventLog = () => {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const nextId = useRef(0);

  const log = useCallback(
    (level: LogLevel, type: string, payload?: unknown) => {
      const ts = new Date().toLocaleTimeString(undefined, { hour12: false });
      setEntries((prev) => {
        const entry: LogEntry = { id: nextId.current++, ts, level, type, payload };
        const next = [...prev, entry];
        return next.length > MAX_ENTRIES ? next.slice(-MAX_ENTRIES) : next;
      });
    },
    [],
  );

  const clear = useCallback(() => setEntries([]), []);

  return { entries, log, clear };
};
