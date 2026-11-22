import type { NextRequest } from 'next/server';
import { getQuotation } from '@/lib/queries';
import { renderDocumentHTML } from '@/pdf/document-template';
import { quotationDocumentData, withAutoPrint } from '@/pdf/build-document';

// Renders the quotation on the letterhead as a full HTML page.
// ?print=1 auto-opens the browser print dialog (Save as PDF).
// ?as=proforma prints the same quotation as a PROFORMA INVOICE (PI/… number).

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const data = await getQuotation(id);
  if (!data?.quotation) return new Response('Quotation not found', { status: 404 });

  const as = req.nextUrl.searchParams.get('as') === 'proforma' ? 'proforma' : undefined;
  let html = renderDocumentHTML(quotationDocumentData(data, as));
  if (req.nextUrl.searchParams.get('print') === '1') html = withAutoPrint(html);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
