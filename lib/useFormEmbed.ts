import { useEffect, type RefObject } from "react";

import type { FormsState, LogFn } from "@/lib/types";
import { rowsToRecord } from "@/lib/format";

interface Params {
  containerRef: RefObject<HTMLElement>;
  state: FormsState;
  scriptReady: boolean;
  /** when false, the embed is torn down (used by the modal demo) */
  active: boolean;
  log: LogFn;
}

/**
 * Mount a Journeybee lead form into `containerRef` and wire its callbacks into
 * the event log. Any change to the form id / company / prefill / customization
 * tears the old iframe down (`destroy`) and re-mounts cleanly — no duplicates.
 */
export const useFormEmbed = ({
  containerRef,
  state,
  scriptReady,
  active,
  log,
}: Params) => {
  const { formUuid, companyName, prefill, customization, debug } = state;
  // Serialised so the effect re-runs on any deep change.
  const prefillKey = JSON.stringify(prefill);
  const customizationKey = JSON.stringify(customization);

  useEffect(() => {
    if (!active || !scriptReady || !formUuid) return;
    const el = containerRef.current;
    const journeybee = typeof window !== "undefined" ? window.journeybee : undefined;
    if (!el || !journeybee) return;

    const cleanPrefill = rowsToRecord(prefill);
    const hasPrefill = Object.keys(cleanPrefill).length > 0;
    const hasCustomization = Object.keys(customization).length > 0;

    journeybee("init", formUuid, el, {
      companyName: companyName || "journeybee",
      ...(hasPrefill ? { prefill: cleanPrefill } : {}),
      ...(hasCustomization ? { customization } : {}),
      debug,
      onReady: () => log("info", "ready"),
      onSuccess: (data: unknown) => log("success", "formSubmission:success", data),
      onError: (data: unknown) => log("error", "error", data),
      onValidation: (data: unknown) => log("warn", "formValidation", data),
    });

    // Diagnostic: surface the actual iframe URL the SDK built — its origin tells
    // you which forms server is serving the form, and the query string shows
    // whether `customization` + `prefill_*` are actually being sent.
    const srcTimer = window.setTimeout(() => {
      const iframe = el.querySelector("iframe");
      log("info", "iframe:src", { src: iframe?.getAttribute("src") ?? "(no iframe mounted)" });
    }, 400);

    return () => {
      window.clearTimeout(srcTimer);
      // The forms SDK's destroy() can throw if the iframe-resizer CDN script
      // hasn't loaded yet (it calls window.iFrameResize.removeListeners). The
      // iframe is already removed by that point, so swallow it — a third-party
      // teardown error must not crash the host page (notably under StrictMode's
      // mount→unmount→remount in dev).
      try {
        window.journeybee?.("destroy", formUuid);
      } catch {
        /* SDK teardown already removed the iframe; ignore resizer cleanup error */
      }
      if (el) el.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    formUuid,
    companyName,
    prefillKey,
    customizationKey,
    debug,
    scriptReady,
    active,
  ]);
};
