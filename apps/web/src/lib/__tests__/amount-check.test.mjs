// Dropped-line guard: amounts the user typed vs what the drafted document carries.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountsIn, missingAmounts } from '../../../../../packages/ai/src/amount-check.ts';

test('reads plain, comma-grouped and worded amounts', () => {
  assert.deepEqual(amountsIn('blanking die 30000, bending die 16,000 and progressive die 1,25,000'), [30000, 16000, 125000]);
  assert.deepEqual(amountsIn('die 1.25 lakh, gauge 30k, jig 45 hazar'), [125000, 30000, 45000]);
  assert.deepEqual(amountsIn('Rs.30000/- aur ₹16000'), [30000, 16000]);
  assert.deepEqual(amountsIn('30000,16000'), [30000, 16000]);
  assert.deepEqual(amountsIn('2L for the die, 1.5L for the jig, plain 125000'), [200000, 150000, 125000]);
  assert.deepEqual(amountsIn('marking die 4500, decide 5000'), [4500, 5000]);
});

test('ignores part numbers, small numbers, dates, document numbers and phones', () => {
  assert.deepEqual(amountsIn('Part 30017AW1002 and part-41928, 2 nos, 18% GST, 45 days, 58-60 HRC, 200x150x25'), []);
  assert.deepEqual(amountsIn('same as QT/26-27/0007 dated 22/09/2026, call 9812345678, delivery 2026-12-01'), []);
  assert.deepEqual(amountsIn('Faridabad 121001, Kolkata- 700038, delivery 22 September 2026, by Dec 2026'), []);
});

test('flags an amount no line carries', () => {
  const input = { items: [{ description: 'Blanking die', qty: 1, rate: 30000 }, { description: 'Blanking and punching die', qty: 1, rate: 55000 }] };
  assert.deepEqual(missingAmounts('blanking die 30000, bending die 16000, blanking and punching die 55000', input), [16000]);
});

test('accepts amounts found as a rate, a line amount, the subtotal, or inside text', () => {
  const input = {
    terms: 'Advance 50000 with the order',
    items: [
      { description: 'Sheet metal die', qty: 2, rate: 45000, groupLabel: '41928' },
      { description: 'Trial charge', qty: 1, rate: 5000 },
    ],
  };
  // 45000 = rate · 90000 = qty × rate · 95000 = subtotal · 50000 in terms · 41928 is the part label
  assert.deepEqual(missingAmounts('part 41928: 2 dies 45000 each (90000), trial 5000, total 95000, advance 50000', input), []);
});

test('says nothing when the user typed no amounts', () => {
  assert.deepEqual(missingAmounts('Sharma Auto ke liye quotation banao', { items: [{ description: 'Die', qty: 1, rate: 30000 }] }), []);
});
