import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind-aware className combiner used by every primitive. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** Stable pretty-print used in generated snippets and the event log. */
export const json = (value: unknown, indent = 2): string =>
  JSON.stringify(value, null, indent);

/** Re-indent a multi-line JSON blob so it nests cleanly inside a snippet. */
export const indentBlock = (block: string, spaces: number): string => {
  const pad = " ".repeat(spaces);
  return block
    .split("\n")
    .map((line, i) => (i === 0 ? line : pad + line))
    .join("\n");
};

/** Drop empty-string / undefined values so generated config stays clean. */
export const pruneEmpty = <T extends Record<string, unknown>>(
  obj: T,
): Partial<T> => {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null || value === "") continue;
    out[key as keyof T] = value as T[keyof T];
  }
  return out;
};

/** Convert key/value editor rows to a record, dropping rows with empty keys. */
export const rowsToRecord = (
  rows: { key: string; value: string }[],
): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const { key, value } of rows) {
    const k = key.trim();
    if (k) out[k] = value;
  }
  return out;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string): boolean => UUID_RE.test(value.trim());
