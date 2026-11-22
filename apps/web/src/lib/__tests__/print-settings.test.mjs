// Print layout settings: flat form values ⇄ the stored letterhead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { printSettingsOf, applyPrintSettings, printSettingChanges, printSettingsInput } from '../print-settings.ts';

const LH = {
  name: 'M.S. ENTERPRISES', factory: 'FACTORY: 5B', office: 'OFFICE: NH 1C', gstin: '06AKQPM8903J1ZN', stateCode: '06',
  bank: { name: 'PNB', acNo: '0483', ifsc: 'PUNB0048320' },
  defaultTerms: ['50% advance', 'GST extra'],
  somethingElse: 'kept',
};

test('reads a letterhead into flat settings, with the standard look as defaults', () => {
  const s = printSettingsOf(LH);
  assert.equal(s.name, 'M.S. ENTERPRISES');
  assert.equal(s.bankName, 'PNB');
  assert.equal(s.defaultTerms, '50% advance\nGST extra');
  assert.equal(s.showHsnOnQuotations, true);
  assert.equal(s.showUom, true);
  assert.equal(s.showBank, true);
  assert.equal(s.accent, '#1c8ea8');
  assert.equal(s.signatory, 'Authorised Signatory');
  assert.equal(printSettingsOf(null).name, '');
});

test('a patch changes only its own fields and keeps everything else', () => {
  const next = applyPrintSettings(LH, { bankAcNo: '9999', showUom: false, defaultTerms: '100% advance\n\n  Delivery 30 days ' });
  assert.deepEqual(next.bank, { name: 'PNB', acNo: '9999', ifsc: 'PUNB0048320' });
  assert.deepEqual(next.defaultTerms, ['100% advance', 'Delivery 30 days']);
  assert.equal(next.layout.showUom, false);
  assert.equal(next.name, 'M.S. ENTERPRISES');
  assert.equal(next.somethingElse, 'kept');
  assert.equal(LH.bank.acNo, '0483'); // the original is not mutated
});

test('the GST state is never changed by retyping the GSTIN', () => {
  // stateCode decides IGST vs CGST + SGST on every new bill — it is set up once, not from a text field.
  assert.equal(applyPrintSettings(LH, { gstin: '27AKQPM8903J1ZN' }).stateCode, '06');
});

test('a broken stored layout does not take the whole letterhead down', async () => {
  const { parseLetterhead } = await import('../../../../../packages/core/src/letterhead.ts');
  const lh = parseLetterhead({ letterhead: { ...LH, layout: { accent: 'not-a-colour' } } });
  assert.equal(lh?.name, 'M.S. ENTERPRISES');
  assert.equal(lh?.layout, undefined);
});

test('lists what changes, in plain words', () => {
  const cur = printSettingsOf(LH);
  assert.deepEqual(printSettingChanges(cur, { bankAcNo: '9999', showBank: false, name: 'M.S. ENTERPRISES' }), [
    { label: 'Bank account no.', value: '0483 → 9999' },
    { label: 'Bank details box', value: 'Shown → Hidden' },
  ]);
  assert.deepEqual(printSettingChanges(cur, { defaultTerms: '50% advance\nGST extra' }), []);
  assert.deepEqual(printSettingChanges(cur, { accent: '#1F3A5F' }), [{ label: 'Name colour', value: 'Teal (standard) → Navy' }]);
});

test('rejects a malformed GSTIN and colour', () => {
  assert.equal(printSettingsInput.safeParse({ gstin: '06ABC' }).success, false);
  assert.equal(printSettingsInput.safeParse({ accent: 'red' }).success, false);
  assert.equal(printSettingsInput.safeParse({ gstin: '06akqpm8903j1zn', accent: '#8F4F0F' }).success, true);
});
