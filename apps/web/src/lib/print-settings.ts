import { z } from 'zod';
import type { Letterhead } from '@ms/core';

// What the owner can change about every printed document — the letterhead, the
// bank box, the standard terms and a few layout choices. One flat shape shared
// by the Settings form and the AI's update_print_layout card; stored inside
// `tenant.settings.letterhead` (see @ms/core letterhead.ts). Pure, no DB.

// The standard look — the same values pdf/document-template.ts falls back to.
export const DEFAULT_ACCENT = '#1c8ea8';
/** Name colours offered in Settings (any #rrggbb is accepted from the AI). */
export const ACCENT_COLOURS: { value: string; name: string }[] = [
  { value: DEFAULT_ACCENT, name: 'Teal (standard)' },
  { value: '#1f3a5f', name: 'Navy' },
  { value: '#8f4f0f', name: 'Brown' },
  { value: '#2c7a56', name: 'Green' },
  { value: '#8c2f39', name: 'Maroon' },
  { value: '#222222', name: 'Black' },
];
export const DEFAULT_FOOTER_NOTE = 'Subject to Faridabad jurisdiction';
export const DEFAULT_SIGNATORY = 'Authorised Signatory';

const line = (max: number) => z.string().trim().max(max);
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;

export const printSettingsInput = z.object({
  name: line(80).min(1, 'Type the company name'),
  factory: line(200),
  office: line(200),
  gstin: line(15).transform((s) => s.toUpperCase()).refine((s) => s === '' || GSTIN_RE.test(s), 'That GSTIN doesn’t look right — it has 15 characters, like 06ABCDE1234F1Z5'),
  bankName: line(80),
  bankAcNo: line(30),
  bankIfsc: line(15).transform((s) => s.toUpperCase()),
  /** Standard terms, one per line. */
  defaultTerms: z.string().max(3000),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i, 'Pick a colour from the list'),
  showHsnOnQuotations: z.boolean(),
  showUom: z.boolean(),
  showBank: z.boolean(),
  footerNote: line(120),
  signatory: line(60),
}).partial();

export type PrintSettings = Required<z.infer<typeof printSettingsInput>>;
export type PrintSettingsPatch = Partial<PrintSettings>;

const termLines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** Current values, flat, with the standard look filled in where nothing is stored. */
export function printSettingsOf(lh: Letterhead | null): PrintSettings {
  const l = lh?.layout;
  return {
    name: lh?.name ?? '',
    factory: lh?.factory ?? '',
    office: lh?.office ?? '',
    gstin: lh?.gstin ?? '',
    bankName: lh?.bank?.name ?? '',
    bankAcNo: lh?.bank?.acNo ?? '',
    bankIfsc: lh?.bank?.ifsc ?? '',
    defaultTerms: (lh?.defaultTerms ?? []).join('\n'),
    accent: l?.accent ?? DEFAULT_ACCENT,
    showHsnOnQuotations: l?.showHsnOnQuotations !== false,
    showUom: l?.showUom !== false,
    showBank: l?.showBank !== false,
    footerNote: l?.footerNote || DEFAULT_FOOTER_NOTE,
    signatory: l?.signatory || DEFAULT_SIGNATORY,
  };
}

/** A new letterhead with the patch applied. Keys the patch doesn't name are kept as they were. */
export function applyPrintSettings(lh: Letterhead | null, patch: PrintSettingsPatch): Letterhead {
  const s = { ...printSettingsOf(lh), ...patch };
  return {
    ...(lh ?? {}),
    name: s.name,
    factory: s.factory,
    office: s.office,
    gstin: s.gstin,
    bank: { name: s.bankName, acNo: s.bankAcNo, ifsc: s.bankIfsc },
    defaultTerms: termLines(s.defaultTerms),
    layout: {
      ...(lh?.layout ?? {}),
      accent: s.accent,
      showHsnOnQuotations: s.showHsnOnQuotations,
      showUom: s.showUom,
      showBank: s.showBank,
      footerNote: s.footerNote,
      signatory: s.signatory,
    },
  };
}

const LABELS: Record<keyof PrintSettings, string> = {
  name: 'Company name', factory: 'Factory address line', office: 'Office address line', gstin: 'GSTIN',
  bankName: 'Bank name', bankAcNo: 'Bank account no.', bankIfsc: 'Bank IFSC',
  defaultTerms: 'Standard terms', accent: 'Name colour',
  showHsnOnQuotations: 'HSN column on quotations', showUom: 'Unit column', showBank: 'Bank details box',
  footerNote: 'Bottom line', signatory: 'Signature line',
};

const show = (key: keyof PrintSettings, v: string | boolean): string => {
  if (typeof v === 'boolean') return v ? 'Shown' : 'Hidden';
  if (key === 'defaultTerms') return termLines(v).join(' · ') || '(none)';
  if (key === 'accent') return ACCENT_COLOURS.find((c) => c.value === v.toLowerCase())?.name ?? v;
  return v || '(blank)';
};

/** "Bank account no.: 0483 → 9999" for every field the patch really changes. */
export function printSettingChanges(cur: PrintSettings, patch: PrintSettingsPatch): { label: string; value: string }[] {
  return (Object.keys(LABELS) as (keyof PrintSettings)[])
    .filter((k) => patch[k] !== undefined && show(k, patch[k]!) !== show(k, cur[k]))
    .map((k) => ({ label: LABELS[k], value: `${show(k, cur[k])} → ${show(k, patch[k]!)}` }));
}
