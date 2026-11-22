'use client';
import { useActionState, useEffect, useState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { useToast } from '@/components/toast';
import { ACCENT_COLOURS, type PrintSettings } from '@/lib/print-settings';
import { updatePrintSettingsAction, type ActionState } from './actions';

// The preview shows the real print page at 55% so a whole A4 sheet fits beside the form.
// (a little larger than A4 so the sheet's own margins fit without scrollbars)
const A4 = { w: 860, h: 1200 };
const SCALE = 0.52;

function Text({ name, label, value, hint, placeholder }: { name: keyof PrintSettings; label: string; value: string; hint?: string; placeholder?: string }) {
  return (
    <div>
      <label className="label" htmlFor={`pl-${name}`}>{label}</label>
      <input id={`pl-${name}`} name={name} defaultValue={value} placeholder={placeholder} className="field" />
      {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  );
}

function Toggle({ name, label, hint, on }: { name: keyof PrintSettings; label: string; hint?: string; on: boolean }) {
  return (
    <label className="flex items-start gap-3 min-h-[44px] sm:min-h-0 cursor-pointer">
      <input type="checkbox" name={name} defaultChecked={on} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
      <span className="text-sm text-ink">
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function LayoutForm({ settings, sampleHref }: { settings: PrintSettings; sampleHref: string | null }) {
  const [state, action] = useActionState<ActionState, FormData>(updatePrintSettingsAction, {});
  const [accent, setAccent] = useState(settings.accent);
  const toast = useToast();

  useEffect(() => {
    if (state.ok) toast({ title: 'Layout saved', description: 'Every document now prints this way.', variant: 'success' });
    else if (state.error) toast({ title: 'Could not save', description: state.error, variant: 'error' });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const section = 'card p-4 grid gap-4';
  const heading = 'font-medium text-sm text-ink';

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
      <form action={action} className="grid gap-4">
        <section className={section} aria-labelledby="pl-letterhead">
          <h2 id="pl-letterhead" className={heading}>Letterhead</h2>
          <Text name="name" label="Company name" value={settings.name} />
          <Text name="factory" label="First address line" value={settings.factory} placeholder="FACTORY: …" />
          <Text name="office" label="Second address line" value={settings.office} placeholder="OFFICE ADDRESS: …" />
          <Text name="gstin" label="GSTIN" value={settings.gstin} hint="Printed on the letterhead. It does not change how GST is worked out." />
          <div>
            <span className="label">Colour of the company name</span>
            <input type="hidden" name="accent" value={accent} />
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour of the company name">
              {ACCENT_COLOURS.map((c) => (
                <button
                  key={c.value} type="button" role="radio" aria-checked={accent === c.value} title={c.name}
                  onClick={() => setAccent(c.value)}
                  className={`min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-2 rounded-lg border px-3 text-xs ${accent === c.value ? 'border-accent bg-accent-soft text-ink font-medium' : 'border-line-strong bg-surface text-muted hover:bg-surface-2'}`}
                >
                  <span className="h-4 w-4 rounded-full border border-line-strong" style={{ background: c.value }} aria-hidden />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className={section} aria-labelledby="pl-bank">
          <h2 id="pl-bank" className={heading}>Bank details</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Text name="bankName" label="Bank name" value={settings.bankName} />
            <Text name="bankAcNo" label="Account no." value={settings.bankAcNo} />
            <Text name="bankIfsc" label="IFSC" value={settings.bankIfsc} />
          </div>
          <Toggle name="showBank" label="Print the bank details box on quotations and bills" on={settings.showBank}
            hint="A customer statement always shows it — it asks them to pay into this account." />
        </section>

        <section className={section} aria-labelledby="pl-terms">
          <h2 id="pl-terms" className={heading}>Standard terms &amp; conditions</h2>
          <div>
            <label className="label" htmlFor="pl-defaultTerms">One term per line — numbers are added when printing</label>
            <textarea id="pl-defaultTerms" name="defaultTerms" defaultValue={settings.defaultTerms} rows={7} className="field" />
            <p className="text-xs text-muted mt-1">
              New quotations and bills start with these. A document where you typed its own terms keeps them.
            </p>
          </div>
        </section>

        <section className={section} aria-labelledby="pl-layout">
          <h2 id="pl-layout" className={heading}>What prints</h2>
          <Toggle name="showHsnOnQuotations" label="HSN/SAC column on quotations and proforma invoices" on={settings.showHsnOnQuotations}
            hint="GST bills always print HSN — the law needs it." />
          <Toggle name="showUom" label="Unit column (NOS, SET…)" on={settings.showUom}
            hint="When hidden, the unit prints next to the quantity." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Text name="signatory" label="Words under the signature line" value={settings.signatory} />
            <Text name="footerNote" label="Small line at the bottom" value={settings.footerNote} />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Save layout</SubmitButton>
          {sampleHref && (
            <a href={sampleHref} target="_blank" rel="noreferrer" className="text-sm text-steel hover:underline xl:hidden">
              See it on your latest document ↗
            </a>
          )}
        </div>
      </form>

      {sampleHref && (
        <aside className="hidden xl:block sticky top-[68px]" aria-label="Preview">
          <p className="text-xs text-muted mb-2">
            Your latest document, as saved — it refreshes when you save.{' '}
            <a href={sampleHref} target="_blank" rel="noreferrer" className="text-steel hover:underline">Open full size ↗</a>
          </p>
          <div className="card overflow-hidden" style={{ width: A4.w * SCALE, height: A4.h * SCALE }}>
            <iframe
              key={state.savedAt ?? 0}
              src={sampleHref}
              title="Document preview"
              tabIndex={-1}
              className="origin-top-left border-0 bg-white"
              style={{ width: A4.w, height: A4.h, transform: `scale(${SCALE})` }}
            />
          </div>
        </aside>
      )}
    </div>
  );
}
