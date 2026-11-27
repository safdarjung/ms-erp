// Document-number renames: what counts as an auto-format number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autoNumberParts, cleanDocNumber } from '../doc-number.ts';

test('auto-format numbers parse to fy + sequence', () => {
  assert.deepEqual(autoNumberParts('QT', 'QT/26-27/0012'), { fy: '26-27', n: 12 });
  assert.deepEqual(autoNumberParts('INV', ' inv/26-27/7 '), { fy: '26-27', n: 7 });
});

test('anything else is a free-form number', () => {
  assert.equal(autoNumberParts('QT', 'MSE/Q/2026/45'), null);
  assert.equal(autoNumberParts('QT', 'INV/26-27/0012'), null); // other doc type's prefix
  assert.equal(autoNumberParts('QT', 'QT-26-27-0012'), null);
});

test('cleanDocNumber trims and rejects empty', () => {
  assert.equal(cleanDocNumber('  QT/26-27/0045  '), 'QT/26-27/0045');
  assert.equal(cleanDocNumber('MSE  Q 45'), 'MSE Q 45');
  assert.equal(cleanDocNumber('   '), null);
  assert.equal(cleanDocNumber(undefined), null);
});
