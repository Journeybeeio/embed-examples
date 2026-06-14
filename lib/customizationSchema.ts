import { z } from "zod";

// Client-side mirror of Journeybee's server `formCustomizationSchema`
// (packages/types/src/schemas/forms/customization.ts). The forms server rejects
// any customization that fails these exact rules, so we validate here too — the
// playground shows you the same error before you ever hit the wire.
//
// Colors must be hex / rgb / rgba. Sizes must include units. This is what keeps
// CSS-injection out of the embedded form.

const colorSchema = z
  .string()
  .regex(
    /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$|^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$|^rgba\(\d{1,3},\s*\d{1,3},\s*\d{1,3},\s*[0-1](\.\d+)?\)$/,
    { message: "Invalid color. Use hex (#RRGGBB), rgb(r,g,b), or rgba(r,g,b,a)" },
  );

const fontFamilySchema = z
  .string()
  .regex(/^[a-zA-Z\s,'"-]+$/, { message: "Invalid font family format" });

const sizeSchema = z
  .string()
  .regex(/^[0-9]+(px|rem|em|%|vh|vw)$/, {
    message: "Size must include units (px, rem, em, %, vh, vw)",
  });

const borderRadiusSchema = z.union([
  z.literal("none"),
  z.literal("sm"),
  z.literal("md"),
  z.literal("lg"),
  z.literal("full"),
  sizeSchema,
]);

const themeConfigSchema = z.object({
  colors: z
    .object({
      primary: colorSchema.optional(),
      secondary: colorSchema.optional(),
      background: colorSchema.optional(),
      text: colorSchema.optional(),
      border: colorSchema.optional(),
      error: colorSchema.optional(),
      success: colorSchema.optional(),
    })
    .optional(),
  typography: z
    .object({
      fontFamily: fontFamilySchema.optional(),
      fontSize: z
        .object({
          base: sizeSchema.optional(),
          label: sizeSchema.optional(),
          input: sizeSchema.optional(),
        })
        .optional(),
      fontWeight: z
        .union([
          z.literal("normal"),
          z.literal("medium"),
          z.literal("semibold"),
          z.literal("bold"),
        ])
        .optional(),
    })
    .optional(),
  spacing: z
    .object({ padding: sizeSchema.optional(), gap: sizeSchema.optional() })
    .optional(),
  borders: z
    .object({
      width: sizeSchema.optional(),
      radius: borderRadiusSchema.optional(),
      style: z.enum(["solid", "dashed", "dotted"]).optional(),
    })
    .optional(),
  layout: z
    .object({
      maxWidth: sizeSchema.optional(),
      columns: z.enum(["1", "2"]).optional(),
    })
    .optional(),
});

const fieldCustomizationSchema = z.object({
  label: z
    .object({
      text: z.string().optional(),
      required: z.boolean().optional(),
      hide: z.boolean().optional(),
    })
    .optional(),
  placeholder: z.string().optional(),
  defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
  validation: z
    .object({
      required: z.boolean().optional(),
      pattern: z.string().optional(),
      minLength: z.number().optional(),
      maxLength: z.number().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      customMessage: z.string().optional(),
    })
    .optional(),
});

export const formCustomizationSchema = z.object({
  theme: themeConfigSchema.optional(),
  fields: z.record(z.string(), fieldCustomizationSchema).optional(),
  layout: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      submitButton: z
        .object({
          text: z.string().optional(),
          position: z.enum(["left", "center", "right"]).optional(),
        })
        .optional(),
      showBranding: z.boolean().optional(),
    })
    .optional(),
});

export type FormCustomization = z.infer<typeof formCustomizationSchema>;

/** Parse + validate a raw JSON string. Returns either the value or a message. */
export const parseCustomization = (
  raw: string,
): { ok: true; value: FormCustomization } | { ok: false; error: string } => {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: {} };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (e) {
    return { ok: false, error: `Invalid JSON: ${(e as Error).message}` };
  }

  const result = formCustomizationSchema.safeParse(parsed);
  if (!result.success) {
    const first = result.error.issues[0];
    const path = first?.path.join(".") || "(root)";
    return { ok: false, error: `${path}: ${first?.message ?? "invalid"}` };
  }
  return { ok: true, value: result.data };
};
