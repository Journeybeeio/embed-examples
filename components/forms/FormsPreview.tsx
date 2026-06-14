import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/primitives/Button";
import { PreviewFrame } from "@/components/playground/PreviewFrame";
import { useFormEmbed } from "@/lib/useFormEmbed";
import type { FormsState, LogFn } from "@/lib/types";

type ScriptStatus = "idle" | "loading" | "ready" | "error";

interface Props {
  state: FormsState;
  scriptStatus: ScriptStatus;
  log: LogFn;
}

const ModalForm = ({
  state,
  scriptReady,
  log,
  onClose,
}: {
  state: FormsState;
  scriptReady: boolean;
  log: LogFn;
  onClose: () => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  useFormEmbed({ containerRef, state, scriptReady, active: true, log });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
          <span className="text-sm font-semibold">Contact form</span>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto">
          {/* Full-bleed: the iframe spans the whole modal width; the form's own
              theme.spacing.padding provides the inset. */}
          <div
            ref={containerRef}
            className="[&>iframe]:block [&>iframe]:min-h-[520px] [&>iframe]:!w-full"
          />
        </div>
      </div>
    </div>
  );
};

export const FormsPreview = ({ state, scriptStatus, log }: Props) => {
  const inlineRef = useRef<HTMLDivElement>(null);
  const scriptReady = scriptStatus === "ready";
  const [modalOpen, setModalOpen] = useState(false);

  useFormEmbed({
    containerRef: inlineRef,
    state,
    scriptReady,
    active: state.renderMode === "inline",
    log,
  });

  // Close the modal if the user switches back to inline.
  useEffect(() => {
    if (state.renderMode === "inline") setModalOpen(false);
  }, [state.renderMode]);

  return (
    <>
      <PreviewFrame
        ref={inlineRef}
        title="Live preview"
        status={scriptStatus}
        minHeight={state.renderMode === "inline" ? 560 : 200}
        mountClassName="[&>iframe]:block [&>iframe]:min-h-[520px] [&>iframe]:w-full"
        action={
          state.renderMode === "modal" ? (
            <Button
              size="sm"
              disabled={!scriptReady || !state.formUuid}
              onClick={() => setModalOpen(true)}
            >
              Open form
            </Button>
          ) : undefined
        }
      >
        {state.renderMode === "modal" && (
          <p className="px-1 pt-3 text-xs text-zinc-400">
            Modal mode — click “Open form” to mount the form in an overlay.
          </p>
        )}
        {scriptStatus === "error" && (
          <p className="px-1 pt-3 text-xs text-rose-600">
            Couldn’t load the loader script from {state.formsBaseUrl}/api/embed.
            Check the base URL.
          </p>
        )}
      </PreviewFrame>

      {modalOpen && (
        <ModalForm
          state={state}
          scriptReady={scriptReady}
          log={log}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
};
