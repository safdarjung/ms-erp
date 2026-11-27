// Renaming a document number (AI "change the quotation number to …").
// Pure — no imports — so node's test runner can load it directly.

/**
 * The financial year + sequence of a number in the app's own auto format
 * (e.g. "QT/26-27/0012" → { fy: '26-27', n: 12 }), or null for any other text.
 * Used to refuse a rename to a number the sequence hasn't reached yet — the
 * app would hand that number out again later and two documents would share it.
 */
export function autoNumberParts(prefix: string, number: string): { fy: string; n: number } | null {
  const m = /^([A-Za-z]+)\/(\d{2}-\d{2})\/(\d+)$/.exec(number.trim());
  if (!m || m[1]!.toUpperCase() !== prefix.toUpperCase()) return null;
  return { fy: m[2]!, n: Number(m[3]) };
}

/** A typed document number, tidied: trimmed, inner spaces collapsed. Empty → null. */
export function cleanDocNumber(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s ? s : null;
}
