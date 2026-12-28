import test from 'node:test';
import assert from 'node:assert/strict';
import { dueSoon } from '../src/reminders.js';

test('reminds people the day before, not the day after', () => {
  const library = { loans: [{ reader: 'late', due: '2026-03-04' }, { reader: 'soon', due: '2026-03-06' }] };
  assert.deepEqual(dueSoon(library, '2026-03-05').map((loan) => loan.reader), ['soon']);
});
