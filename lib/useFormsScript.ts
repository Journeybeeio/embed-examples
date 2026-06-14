import { useEffect, useState } from "react";

// The Journeybee forms loader. Injecting this <script> defines the global
// `window.journeybee(action, ...)` function (it also async-loads the full SDK
// and replays any queued calls). See packages/forms/pages/api/embed/sdk.js.ts.

declare global {
  interface Window {
    journeybee?: (action: string, ...args: unknown[]) => unknown;
  }
}

const SCRIPT_ID = "journeybee-forms-loader";

// Only load once we have a full absolute origin — otherwise a partial value
// (mid-typing, e.g. "http") would resolve `${baseUrl}/api/embed` relative to the
// playground origin and 404.
const ABSOLUTE_ORIGIN = /^https?:\/\/[^/]+/i;

type Status = "idle" | "loading" | "ready" | "error";

/**
 * Idempotently load the forms loader from `${baseUrl}/api/embed`. Changing the
 * base URL fully reloads the script (the loader bakes its origin in), so we
 * remove the old tag and delete `window.journeybee` before re-injecting.
 */
export const useFormsScript = (baseUrl: string) => {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!ABSOLUTE_ORIGIN.test(baseUrl)) {
      setStatus("idle");
      return;
    }

    const normalized = baseUrl.replace(/\/+$/, "");
    const existing = document.getElementById(SCRIPT_ID);
    const expectedSrc = `${normalized}/api/embed`;

    // If a script for a different base URL is mounted, tear it down first.
    if (existing && existing.getAttribute("src") !== expectedSrc) {
      existing.remove();
      delete window.journeybee;
    }

    if (window.journeybee) {
      setStatus("ready");
      return;
    }

    setStatus("loading");
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = expectedSrc;
    script.async = true;

    const onLoad = () => setStatus("ready");
    const onError = () => setStatus("error");
    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);
    document.body.appendChild(script);

    return () => {
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
    };
  }, [baseUrl]);

  return status;
};
