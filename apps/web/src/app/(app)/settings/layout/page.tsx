import { redirect } from 'next/navigation';
import { withTenant, quotation, taxInvoice, desc } from '@ms/db';
import { requireUser, can } from '@/lib/rbac';
import { readLetterhead } from '@/lib/documents';
import { printSettingsOf } from '@/lib/print-settings';
import { NAV, NAV_GROUPS } from '@/lib/nav-labels';
import { AskAiLink } from '@/components/app-shell';
import { LayoutForm } from './layout-form';

export const metadata = { title: 'Bill & quotation layout' };

export default async function PrintLayoutPage() {
  const user = await requireUser();
  if (!can(user, 'settings.manage')) redirect(NAV.dashboard.href);

  const { settings, sampleHref } = await withTenant(user.tenantId, user.userId, async (tx) => {
    const lh = await readLetterhead(tx);
    // A real document to preview the look on: the newest quotation, else the newest bill.
    const [q] = await tx.select({ id: quotation.id }).from(quotation).orderBy(desc(quotation.createdAt)).limit(1);
    const [b] = q ? [] : await tx.select({ id: taxInvoice.id }).from(taxInvoice).orderBy(desc(taxInvoice.createdAt)).limit(1);
    return {
      settings: printSettingsOf(lh),
      sampleHref: q ? `/print/quotation/${q.id}` : b ? `/print/invoice/${b.id}` : null,
    };
  });

  return (
    <div className="max-w-6xl">
      <p className="text-xs text-muted">{NAV_GROUPS.settings}</p>
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Bill &amp; quotation layout</h1>
      <p className="text-sm text-muted mb-5 max-w-2xl leading-relaxed">
        How every quotation, proforma invoice, bill, statement and receipt prints — your letterhead, bank details,
        standard terms and which columns show. Saving changes all documents at once, old and new.
        To change the terms or lines of <b>one</b> bill or quotation, open it and tap <b>Edit</b>.
      </p>
      <LayoutForm settings={settings} sampleHref={sampleHref} />
      <p className="text-xs text-muted mt-4">
        Or just tell the AI:{' '}
        <AskAiLink question="Change the bank account number printed on our bills" className="text-accent hover:underline">✦ “Bank account number badal do”</AskAiLink>
      </p>
    </div>
  );
}
