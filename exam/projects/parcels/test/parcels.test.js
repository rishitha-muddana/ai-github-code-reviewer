import test from 'node:test';
import assert from 'node:assert/strict';
import { chargeableGrams } from '../src/weight.js';
import { quote } from '../src/quote.js';
import { readForm } from '../src/form.js';
import { label } from '../src/labels.js';
import { labelPage } from '../src/print.js';
import { addEvent, status, summary } from '../src/tracking.js';

test('light boxes are charged by size', () => {
  assert.equal(chargeableGrams({ grams: 500, length: 50, width: 40, height: 30 }), 12000);
  assert.equal(chargeableGrams({ grams: 3000, length: 10, width: 10, height: 10 }), 3000);
});

test('quotes by the started kilo', () => {
  assert.equal(quote({ grams: 2100, length: 10, width: 10, height: 10 }), 860);
});

test('the form refuses empty fields', () => {
  assert.throws(() => readForm({ weight: '', length: 1, width: 1, height: 1 }), /Weight/);
});

test('prints a label', () => {
  const page = labelPage(label({ code: 'P-1', name: 'Ana Ruiz', street: '4 Hill Rd', city: 'Leeds' }));
  assert.match(page, /<p>Ana Ruiz<\/p>/);
});

test('shows the newest status', () => {
  const parcel = { code: 'P-1', events: [] };
  addEvent(parcel, 'collected', '2026-03-01T09:00Z');
  addEvent(parcel, 'delivered', '2026-03-02T09:00Z');
  assert.equal(status(parcel), 'delivered');
  assert.match(summary(parcel), /P-1: delivered/);
});
