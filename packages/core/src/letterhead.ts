import { z } from 'zod';

// Tenant letterhead/branding stored in `tenant.settings.letterhead` (jsonb).
// Shape matches the seeded M.S. Enterprises letterhead (packages/db/src/seed.ts)
// and the PDF template contract. Parsed leniently — extra keys pass through and
// a partially-filled letterhead still renders.
/**
 * How every printed document looks (`letterhead.layout`). Everything is
 * optional — a missing value means the standard look, so old tenants print
 * exactly as before.
 */
export const printLayoutSchema = z.object({
  /** Colour of the company name band, `#rrggbb`. */
  accent: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  /** HSN/SAC column on quotations and proforma invoices. GST bills always print it. */
  showHsnOnQuotations: z.boolean().optional(),
  /** Unit column (NOS, SET…). */
  showUom: z.boolean().optional(),
  /** "Our Bank Details" box. */
  showBank: z.boolean().optional(),
  /** Small line at the very bottom (default "Subject to Faridabad jurisdiction"). */
  footerNote: z.string().trim().max(120).optional(),
  /** Words under the signature line (default "Authorised Signatory"). */
  signatory: z.string().trim().max(60).optional(),
}).passthrough();

export const letterheadSchema = z.object({
  name: z.string().optional(),
  factory: z.string().optional(),
  office: z.string().optional(),
  gstin: z.string().optional(),
  stateCode: z.string().optional(),
  bank: z.object({
    name: z.string(),
    acNo: z.string(),
    ifsc: z.string(),
  }).optional(),
  defaultTerms: z.array(z.string()).optional(),
  layout: printLayoutSchema.optional(),
}).passthrough();

export type PrintLayout = z.infer<typeof printLayoutSchema>;
export type Letterhead = z.infer<typeof letterheadSchema>;

/** Safely extract the letterhead from a tenant `settings` jsonb value. */
export function parseLetterhead(settings: unknown): Letterhead | null {
  if (!settings || typeof settings !== 'object') return null;
  const raw = (settings as Record<string, unknown>).letterhead;
  if (!raw) return null;
  const parsed = letterheadSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  // A bad layout choice must not take the company name, bank and GST state down with it.
  const { layout: _layout, ...rest } = raw as Record<string, unknown>;
  const retry = letterheadSchema.safeParse(rest);
  return retry.success ? retry.data : null;
}
