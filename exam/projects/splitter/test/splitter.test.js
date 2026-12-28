import test from 'node:test';
import assert from 'node:assert/strict';
import { splitEvenly } from '../src/money.js';
import { balances } from '../src/balances.js';
import { settle } from '../src/settle.js';
import { describe } from '../src/describe.js';

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

test('an even split adds up to the total', () => {
  assert.deepEqual(splitEvenly(1000, 3), [334, 333, 333]);
  assert.equal(sum(splitEvenly(9999, 7)), 9999);
});

test('works out who is owed', () => {
  const totals = balances([{ paidBy: 'ana', cents: 3000, people: ['ana', 'ben', 'cy'] }]);
  assert.equal(totals.get('ana'), 2000);
  assert.equal(totals.get('ben'), -1000);
});

test('settling brings everyone back to zero', () => {
  const totals = balances([{ paidBy: 'ana', cents: 3000, people: ['ana', 'ben', 'cy'] }]);
  assert.deepEqual(settle(totals), [
    { from: 'ben', to: 'ana', cents: 1000 },
    { from: 'cy', to: 'ana', cents: 1000 },
  ]);
});

test('describes an expense', () => {
  assert.equal(describe({ paidBy: 'ana', cents: 1250, note: 'lunch' }), 'ana paid 12.50 for lunch');
});
