import test from 'node:test';
import assert from 'node:assert/strict';
import { book } from '../src/booking.js';
import { cancel } from '../src/cancel.js';

test('moving up from the waiting list uses a visit', () => {
  const person = (name) => ({ name, pass: { visits: 10, used: 0 } });
  const gymClass = { places: 1, people: [], waiting: [] };
  const [ana, ben] = [person('ana'), person('ben')];
  book(gymClass, ana);
  book(gymClass, ben);
  assert.equal(ben.pass.used, 0);
  cancel(gymClass, ana);
  assert.equal(ben.pass.used, 1);
  assert.equal(ana.pass.used, 0);
});
