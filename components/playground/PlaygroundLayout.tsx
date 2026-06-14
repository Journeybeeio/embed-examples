import type { ReactNode } from "react";

/**
 * Three-region playground: controls (left), live preview (top-right), and the
 * snippet + event log (bottom-right). Stacks to a single column under `lg`.
 */
export const PlaygroundLayout = ({
  controls,
  preview,
  snippet,
  log,
}: {
  controls: ReactNode;
  preview: ReactNode;
  snippet: ReactNode;
  log: ReactNode;
}) => (
  <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
    <aside className="scrollbar-thin lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-6 lg:pr-2">
      {controls}
    </aside>
    <div className="min-w-0 space-y-5">
      {preview}
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="min-w-0">{snippet}</div>
        <div className="min-w-0">{log}</div>
      </div>
    </div>
  </div>
);
