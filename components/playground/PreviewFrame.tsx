import { forwardRef, type ReactNode } from "react";

import { cn } from "@/lib/format";

type Status = "idle" | "loading" | "ready" | "error";

const STATUS_META: Record<Status, { dot: string; label: string }> = {
  idle: { dot: "bg-zinc-300", label: "Idle" },
  loading: { dot: "bg-amber-400 animate-pulse", label: "Loading" },
  ready: { dot: "bg-emerald-500", label: "Ready" },
  error: { dot: "bg-rose-500", label: "Error" },
};

interface Props {
  title: string;
  status: Status;
  action?: ReactNode;
  /** rendered above the mount area (e.g. prerequisite notes) */
  banner?: ReactNode;
  children?: ReactNode;
  /** when set, the preview area uses this min-height */
  minHeight?: number;
  /** extra classes on the mount div (e.g. to size the embedded iframe) */
  mountClassName?: string;
}

/** Bordered mount surface with a status chip. The forwarded ref is the host
 *  element the embed (form iframe / portal iframe) mounts into. */
export const PreviewFrame = forwardRef<HTMLDivElement, Props>(
  ({ title, status, action, banner, children, minHeight = 360, mountClassName }, ref) => {
    const meta = STATUS_META[status];
    return (
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className={cn("h-2 w-2 rounded-full", meta.dot)} />
            <span className="text-sm font-medium text-zinc-800">{title}</span>
            <span className="text-xs text-zinc-400">· {meta.label}</span>
          </div>
          {action}
        </div>
        {banner}
        <div className="bg-zinc-50 p-4">
          <div
            ref={ref}
            style={{ minHeight }}
            className={cn(
              "overflow-hidden rounded-lg border border-dashed border-zinc-200 bg-white",
              mountClassName,
            )}
          />
          {children}
        </div>
      </section>
    );
  },
);
PreviewFrame.displayName = "PreviewFrame";
