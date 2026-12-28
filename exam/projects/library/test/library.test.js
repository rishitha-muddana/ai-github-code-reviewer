import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween } from '../src/days.js';
import { lend, renew } from '../src/loans.js';
import { fine } from '../src/fines.js';
import { join, nextReader } from '../src/queue.js';
import { dueSoon, reminderText } from '../src/reminders.js';

test('adds days across a month', () => {
  assert.equal(addDays('2026-01-30', 3), '2026-02-02');
  assert.equal(Math.abs(daysBetween('2026-02-02', '2026-01-30')), 3);
});

test('a loan lasts 21 days and can be renewed', () => {
  const loan = lend({ loans: [] }, 'b1', 'ana', '2026-03-01');
  assert.equal(loan.due, '2026-03-22');
  assert.equal(renew(loan).due, '2026-04-12');
});

test('late books cost 25 cents a day, up to $10', () => {
  assert.equal(fine({ due: '2026-03-01' }, '2026-03-01'), 0);
  assert.equal(fine({ due: '2026-03-01' }, '2026-03-05'), 100);
  assert.equal(fine({ due: '2026-03-01' }, '2026-12-01'), 1000);
});

test('the first person in the queue is next', () => {
  const book = { queue: [] };
  join(book, 'ana');
  join(book, 'ben');
  assert.equal(nextReader(book), 'ana');
});

test('sends reminders for books due today', () => {
  const library = { loans: [{ reader: 'ana', due: '2026-03-05' }, { reader: 'ben', due: '2026-04-05' }] };
  const soon = dueSoon(library, '2026-03-05');
  assert.deepEqual(soon.map((loan) => loan.reader), ['ana']);
  assert.match(reminderText(soon[0]), /due on/);
});
