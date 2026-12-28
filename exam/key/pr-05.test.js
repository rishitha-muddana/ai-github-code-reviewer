import test from 'node:test';
import assert from 'node:assert/strict';
import { balances } from '../src/balances.js';
import { balancesCsv } from '../src/export.js';

test('the spreadsheet has a row for each person', () => {
  const csv = balancesCsv(balances([{ paidBy: 'ana', cents: 3000, people: ['ana', 'ben'] }]));
  assert.equal(csv, 'Name,Balance\nana,15.00\nben,-15.00');
});
