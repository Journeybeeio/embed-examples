// Journeybee lead form — React embed.
// Loads the loader script once, initializes the form on mount, and tears it
// down on unmount (so it never leaks a duplicate iframe).

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    journeybee?: (action: string, ...args: unknown[]) => unknown;
  }
}

const FORM_UUID = "YOUR_FORM_UUID";
const FORMS_BASE_URL = "https://forms.journeybee.io";

export function LeadForm() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const SCRIPT_ID = "journeybee-forms-loader";
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;

    const init = () => {
      if (!ref.current || !window.journeybee) return;
      window.journeybee("init", FORM_UUID, ref.current, {
        companyName: "your-company-slug",
        customization: { theme: { colors: { primary: "#4f46e5" } } },
        onSuccess: (data: unknown) => console.log("submitted", data),
      });
    };

    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `${FORMS_BASE_URL}/api/embed`;
      script.async = true;
      script.addEventListener("load", init);
      document.body.appendChild(script);
    } else if (window.journeybee) {
      init();
    }

    return () => {
      window.journeybee?.("destroy", FORM_UUID);
      if (ref.current) ref.current.innerHTML = "";
    };
  }, []);

  return <div ref={ref} />;
}
