import test from 'node:test';
import assert from 'node:assert/strict';
import { firstMonthPrice } from '../src/billing.js';

test('joining on the 1st costs the full price', () => {
  assert.equal(firstMonthPrice({ plan: 'basic' }, '2026-03-01'), 3000);
  assert.equal(firstMonthPrice({ plan: 'basic' }, '2026-06-16'), 1500);
});
