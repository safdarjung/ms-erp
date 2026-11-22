// Dropped-line guard. A line left out of a quotation or bill is the costliest
// mistake a draft can make, and small models do drop one now and then. This
// compares the amounts the user typed with what the proposed document carries.
// Pure (no imports) so node's test runner can load it directly.

/** Below this a number is far more often a quantity, a %, days or a size than a price. */
const MIN_AMOUNT = 1000;

const UNIT: Record<string, number> = {
  k: 1e3, thousand: 1e3, hazar: 1e3, hazaar: 1e3,
  l: 1e5, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, cr: 1e7,
};

// 1,25,000 · 30,000 · 30000 · 1.25 — then an optional "lakh" / "L" / "k". Not glued to
// letters, "/" or "-", so part numbers (30017AW1002, part-41928) are left alone.
const NUMBER = /(?<![\w/-])(\d{1,3}(?:,\d{2,3})+|\d+)(\.\d+)?(?:\s*(k|l|thousand|hazaa?r|lakhs?|lacs?|crore|cr)\b)?(?![\w/-])/gi;

/** Amounts (₹1,000 and up) written in a text. Dates, document numbers and phone numbers are skipped. */
export function amountsIn(text: string): number[] {
  const cleaned = text
    .replace(/\b[a-z]{2,4}\/\d{2}-\d{2}\/\d+/gi, ' ')        // QT/26-27/0007
    .replace(/\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b/g, ' ')    // 22/09/2026 · 2026-12-01
    // September 2026 · Dec 2026 — whole month words only, so "marking die 4500" keeps its price
    .replace(/\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?,?\s*(?:19|20)\d{2}\b/gi, ' ')
    .replace(/\/-/g, ' ');                                   // 30000/-
  const out = new Set<number>();
  for (const m of cleaned.matchAll(NUMBER)) {
    const whole = m[1]!.replace(/,/g, '');
    if (whole.length >= 10) continue;                        // phone number
    // A bare 6-digit number that isn't a round figure is a PIN code (121001), not a price.
    if (whole.length === 6 && !m[1]!.includes(',') && !m[3] && Number(whole) % 100 !== 0) continue;
    const n = Math.round(Number(whole + (m[2] ?? '')) * (m[3] ? UNIT[m[3].toLowerCase()] ?? 1 : 1) * 100) / 100;
    if (n >= MIN_AMOUNT) out.add(n);
  }
  return [...out];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Every figure a tool input carries: numbers, numbers inside its text, each line's qty × rate, and the lines' total. */
function figuresIn(value: unknown, out: Set<number>): void {
  if (typeof value === 'number') out.add(round2(value));
  else if (typeof value === 'string') for (const n of amountsIn(value)) out.add(n);
  else if (Array.isArray(value)) {
    let total = 0;
    for (const v of value) {
      figuresIn(v, out);
      const line = v as { qty?: unknown; rate?: unknown } | null;
      if (line && typeof line.qty === 'number' && typeof line.rate === 'number') {
        out.add(round2(line.qty * line.rate));
        total += line.qty * line.rate;
      }
    }
    if (total) out.add(round2(total));
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) figuresIn(v, out);
  }
}

/** Amounts the user typed that appear nowhere in the drafted document (rate, line amount, subtotal, or its text). */
export function missingAmounts(userText: string, toolInput: unknown): number[] {
  const typed = amountsIn(userText);
  if (!typed.length) return [];
  const present = new Set<number>();
  figuresIn(toolInput, present);
  return typed.filter((n) => !present.has(n));
}
