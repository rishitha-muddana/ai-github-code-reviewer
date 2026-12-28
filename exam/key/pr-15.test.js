import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteFromForm } from '../src/quote.js';

test('the form weight is in kilograms', () => {
  assert.equal(quoteFromForm({ weight: '2.1', length: '10', width: '10', height: '10' }), 860);
});
