import { amountInWords, stateLabel, type HeaderField, type Letterhead } from '@ms/core';
import { buildTaxLines, type DocumentData } from './document-template';
import { formatDate, proformaNumber } from '@/lib/format';

// Turns stored quotation / bill rows into the template's DocumentData. Shared by
// the logged-in print routes and the public share links so a customer opening a
// shared link sees exactly what the shop prints. Presents stored figures only.

type ItemRow = {
  description: string; hsn: string | null; qty: string; uom: string; rate: string; taxableValue: string; gstRate: string;
  isToolingCharge?: boolean; groupLabel: string | null; groupNote: string | null; attributes: Record<string, string> | null;
};
type CustomerRow = { name: string; address: string | null; gstin: string | null; stateCode: string | null } | null;

/** The letterhead block every printed document shares (documents, statement, receipt). */
export function company(lh: Letterhead | null): DocumentData['company'] {
  return {
    name: lh?.name ?? 'M.S. ENTERPRISES',
    factory: lh?.factory ?? '',
    office: lh?.office ?? '',
    gstin: lh?.gstin ?? '',
    bank: lh?.bank ?? { name: '', acNo: '', ifsc: '' },
    accent: lh?.layout?.accent,
    signatory: lh?.layout?.signatory,
    footerNote: lh?.layout?.footerNote,
  };
}

/** Print-layout choices from Settings. A GST bill always prints HSN, whatever the setting. */
function layoutOf(lh: Letterhead | null, taxInvoice: boolean): DocumentData['layout'] {
  const l = lh?.layout;
  return {
    showHsn: taxInvoice || l?.showHsnOnQuotations !== false,
    showUom: l?.showUom !== false,
    showBank: l?.showBank !== false,
  };
}

function buyer(cust: CustomerRow): DocumentData['buyer'] {
  return {
    name: cust?.name ?? '—',
    addressLines: cust?.address ? [cust.address] : [],
    gstin: cust?.gstin ?? undefined,
    stateLabel: stateLabel(cust?.stateCode) || undefined,
  };
}

const itemsOf = (items: ItemRow[], tooling: boolean): DocumentData['items'] => items.map((i) => ({
  description: i.description,
  hsn: i.hsn ?? '',
  qty: Number(i.qty),
  uom: i.uom,
  rate: Number(i.rate),
  amount: Number(i.taxableValue),
  ...(tooling ? { isTooling: !!i.isToolingCharge } : {}),
  groupLabel: i.groupLabel ?? undefined,
  groupNote: i.groupNote ?? undefined,
  attributes: i.attributes ?? undefined,
}));

/** The document's own extra header lines (delivery, kind attn…), after the standard rows. */
const withHeaderFields = (meta: DocumentData['meta'], fields: HeaderField[] | null | undefined) =>
  [...meta, ...(fields ?? []).map((f) => ({ label: f.label, value: f.value }))];

const termsOf = (terms: string | null, lh: Letterhead | null) =>
  terms ? terms.split(/\r?\n|\\n/).filter((l) => l.trim()) : (lh?.defaultTerms ?? []);

export function invoiceDocumentData(data: {
  invoice: {
    number: string; docDate: Date; poRef: string | null; placeOfSupply: string | null; isInterstate: boolean; type: string;
    subtotal: string; cgst: string; sgst: string; igst: string; roundOff: string; grandTotal: string;
    terms: string | null; notes: string | null; columnDefs: DocumentData['columns'] | null;
    headerFields?: HeaderField[] | null;
  };
  items: ItemRow[];
  customer: CustomerRow;
  letterhead: Letterhead | null;
}): DocumentData {
  const { invoice: inv, items, customer: cust, letterhead: lh } = data;
  const meta: DocumentData['meta'] = [{ label: 'Date', value: formatDate(inv.docDate) }];
  if (inv.poRef) meta.push({ label: 'PO Ref.', value: inv.poRef });
  if (inv.placeOfSupply) meta.push({ label: 'Place of Supply', value: stateLabel(inv.placeOfSupply) });
  meta.push({ label: 'Tax Type', value: inv.isInterstate ? 'IGST (inter-state)' : 'CGST + SGST' });
  return {
    docLabel: inv.type === 'proforma' ? 'PROFORMA INVOICE' : 'TAX INVOICE',
    company: company(lh),
    layout: layoutOf(lh, true),
    buyer: buyer(cust),
    number: inv.number,
    meta: withHeaderFields(meta, inv.headerFields),
    columns: inv.columnDefs ?? [],
    items: itemsOf(items, false),
    totals: {
      subtotal: Number(inv.subtotal),
      taxLines: buildTaxLines(inv.isInterstate, items.map((i) => Number(i.gstRate)), {
        cgst: Number(inv.cgst), sgst: Number(inv.sgst), igst: Number(inv.igst),
      }),
      roundOff: Number(inv.roundOff) || undefined,
      grand: Number(inv.grandTotal),
      words: amountInWords(Number(inv.grandTotal)),
    },
    terms: termsOf(inv.terms, lh),
    notes: inv.notes ?? undefined,
  };
}

export function quotationDocumentData(data: {
  quotation: {
    number: string; docDate: Date; validityDays: number; placeOfSupply: string | null; isInterstate: boolean;
    subtotal: string; cgst: string; sgst: string; igst: string; grandTotal: string;
    terms: string | null; notes: string | null; columnDefs: DocumentData['columns'] | null;
    headerFields?: HeaderField[] | null;
  };
  items: ItemRow[];
  customer: CustomerRow;
  letterhead: Letterhead | null;
}, as?: 'proforma'): DocumentData {
  const { quotation: q, items, customer: cust, letterhead: lh } = data;
  const proforma = as === 'proforma';
  const validTill = new Date(q.docDate.getTime() + q.validityDays * 86_400_000);
  const meta: DocumentData['meta'] = [
    { label: 'Date', value: formatDate(q.docDate) },
    { label: 'Valid Until', value: `${formatDate(validTill)} (${q.validityDays} days)` },
  ];
  if (proforma) meta.push({ label: 'Quotation Ref.', value: q.number });
  if (q.placeOfSupply) meta.push({ label: 'Place of Supply', value: stateLabel(q.placeOfSupply) });
  meta.push({ label: 'Tax Type', value: q.isInterstate ? 'IGST (inter-state)' : 'CGST + SGST' });
  return {
    docLabel: proforma ? 'PROFORMA INVOICE' : 'QUOTATION',
    company: company(lh),
    layout: layoutOf(lh, false),
    buyer: buyer(cust),
    number: proforma ? proformaNumber(q.number) : q.number,
    meta: withHeaderFields(meta, q.headerFields),
    columns: q.columnDefs ?? [],
    items: itemsOf(items, true),
    totals: {
      subtotal: Number(q.subtotal),
      taxLines: buildTaxLines(q.isInterstate, items.map((i) => Number(i.gstRate)), {
        cgst: Number(q.cgst), sgst: Number(q.sgst), igst: Number(q.igst),
      }),
      grand: Number(q.grandTotal),
      words: amountInWords(Number(q.grandTotal)),
    },
    terms: termsOf(q.terms, lh),
    notes: q.notes ?? undefined,
  };
}

/** `?print=1` — open the browser's print dialog (Save as PDF) once the page has loaded. */
export function withAutoPrint(html: string): string {
  return html.replace('</body>', '<script>window.addEventListener("load",function(){setTimeout(function(){window.print();},250);});</script></body>');
}
