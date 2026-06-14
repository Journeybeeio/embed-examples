import type { FormsState } from "@/lib/types";
import { indentBlock, json, rowsToRecord } from "@/lib/format";

/** Plain HTML + script-tag embed — the simplest way to drop a form on any site. */
export const buildFormsHtmlSnippet = (s: FormsState): string => {
  const prefill = rowsToRecord(s.prefill);
  const hasPrefill = Object.keys(prefill).length > 0;
  const hasCustomization = Object.keys(s.customization).length > 0;

  const lines: string[] = [
    `    companyName: ${JSON.stringify(s.companyName || "journeybee")},`,
  ];
  if (hasPrefill) {
    lines.push(`    prefill: ${indentBlock(json(prefill, 2), 4)},`);
  }
  if (hasCustomization) {
    lines.push(
      `    customization: ${indentBlock(json(s.customization, 2), 4)},`,
    );
  }
  lines.push(`    onSuccess: function (data) { console.log("submitted", data); },`);
  if (s.debug) lines.push(`    debug: true,`);

  return `<!-- Journeybee lead form embed -->
<div id="jb-form"></div>

<script src="${s.formsBaseUrl}/api/embed"></script>
<script>
  window.journeybee("init", "${s.formUuid || "YOUR_FORM_UUID"}", document.getElementById("jb-form"), {
${lines.join("\n")}
  });
</script>`;
};
