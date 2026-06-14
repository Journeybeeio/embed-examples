import type { FormCustomization } from "@/lib/customizationSchema";

// ── Forms playground state ───────────────────────────────────────────────────

export type RenderMode = "inline" | "modal";

export interface FormsState {
  formsBaseUrl: string;
  formUuid: string;
  companyName: string;
  /** key/value pairs sent as prefill_<key> query params */
  prefill: { key: string; value: string }[];
  /** parsed customization object (validated against formCustomizationSchema) */
  customization: FormCustomization;
  /** the raw JSON text the user is editing (may be mid-edit / invalid) */
  customizationRaw: string;
  debug: boolean;
  renderMode: RenderMode;
}

// ── Portal playground state ──────────────────────────────────────────────────

export interface PortalState {
  portalHost: string;
  /** Public company id (companies.uuid) — identifies the tenant, host-independent. */
  company: string;
  /** The subject (email / external id) your backend mints the SSO token for. */
  subject: string;
  /** Optional explicit partnership target (needed to JIT-provision a new user). */
  partnershipUuid: string;
  locale: string;
  theme: string;
  title: string;
}

// ── Shared event log ─────────────────────────────────────────────────────────

export type LogLevel = "info" | "success" | "warn" | "error";

export interface LogEntry {
  id: number;
  ts: string;
  level: LogLevel;
  type: string;
  payload?: unknown;
}

export type LogFn = (level: LogLevel, type: string, payload?: unknown) => void;
