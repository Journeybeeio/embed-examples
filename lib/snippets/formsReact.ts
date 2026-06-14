import type { FormsState } from "@/lib/types";
import { indentBlock, json, rowsToRecord } from "@/lib/format";

/** React embed — loads the loader once, inits on mount, destroys on unmount. */
export const buildFormsReactSnippet = (s: FormsState): string => {
  const prefill = rowsToRecord(s.prefill);
  const hasPrefill = Object.keys(prefill).length > 0;
  const hasCustomization = Object.keys(s.customization).length > 0;

  const opts: string[] = [
    `        companyName: ${JSON.stringify(s.companyName || "journeybee")},`,
  ];
  if (hasPrefill) {
    opts.push(`        prefill: ${indentBlock(json(prefill, 2), 8)},`);
  }
  if (hasCustomization) {
    opts.push(
      `        customization: ${indentBlock(json(s.customization, 2), 8)},`,
    );
  }
  opts.push(`        onSuccess: (data) => console.log("submitted", data),`);
  if (s.debug) opts.push(`        debug: true,`);

  return `import { useEffect, useRef } from "react";

const FORM_UUID = "${s.formUuid || "YOUR_FORM_UUID"}";
const FORMS_BASE_URL = "${s.formsBaseUrl}";

export function LeadForm() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const SCRIPT_ID = "journeybee-forms-loader";
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;

    const init = () => {
      if (!ref.current || !window.journeybee) return;
      window.journeybee("init", FORM_UUID, ref.current, {
${opts.join("\n")}
      });
    };

    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = \`\${FORMS_BASE_URL}/api/embed\`;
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
}`;
};
