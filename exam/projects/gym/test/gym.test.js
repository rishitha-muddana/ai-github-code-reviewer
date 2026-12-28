import test from 'node:test';
import assert from 'node:assert/strict';
import { visitsLeft } from '../src/passes.js';
import { canBookOn } from '../src/rules.js';
import { book } from '../src/booking.js';
import { cancel } from '../src/cancel.js';
import { monthlyPrice } from '../src/billing.js';
import { tellClass } from '../src/messages.js';

const person = (name, visits = 10) => ({ name, email: `${name}@example.com`, plan: 'basic', pass: { visits, used: 0 } });
const yoga = (places) => ({ name: 'Yoga', places, people: [], waiting: [] });

test('booking a class uses one visit', () => {
  const ana = person('ana');
  assert.equal(book(yoga(2), ana), 'booked');
  assert.equal(visitsLeft(ana), 9);
});

test('a full class has a waiting list', () => {
  const gymClass = yoga(1);
  book(gymClass, person('ana'));
  assert.equal(book(gymClass, person('ben')), 'waiting');
});

test('cancelling gives the visit back', () => {
  const gymClass = yoga(2);
  const ana = person('ana');
  book(gymClass, ana);
  assert.equal(cancel(gymClass, ana), true);
  assert.equal(visitsLeft(ana), 10);
});

test('classes can be booked a few days ahead', () => {
  assert.equal(canBookOn('2026-03-06', '2026-03-01'), true);
  assert.equal(canBookOn('2026-05-01', '2026-03-01'), false);
});

test('the basic plan is $30', () => {
  assert.equal(monthlyPrice(person('ana')), 3000);
});

test('messages everyone in a class', async () => {
  const sent = [];
  const gymClass = yoga(2);
  book(gymClass, person('ana'));
  book(gymClass, person('ben'));
  await tellClass({ send: async (message) => sent.push(message.to) }, gymClass, 'Moved to room 2');
  assert.deepEqual(sent, ['ana@example.com', 'ben@example.com']);
});
