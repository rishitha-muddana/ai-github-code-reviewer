import test from 'node:test';
import assert from 'node:assert/strict';
import { hold, isHeld, heldBy } from '../src/holds.js';
import { ticketPrice, orderTotal } from '../src/prices.js';
import { placeOrder } from '../src/orders.js';
import { receipt } from '../src/receipt.js';

const evening = { id: 'S1', title: 'Paper Moon', starts: '19:30' };
const afternoon = { id: 'S2', title: 'Paper Moon', starts: '14:00' };

test('a held seat cannot be held by someone else', () => {
  const holds = new Map();
  assert.equal(hold(holds, 'C4', 'ana', 0), true);
  assert.equal(hold(holds, 'C4', 'ben', 1000), false);
  assert.equal(heldBy(holds, 'C4', 1000), 'ana');
});

test('a hold runs out', () => {
  const holds = new Map();
  hold(holds, 'C4', 'ana', 0);
  assert.equal(isHeld(holds, 'C4', 60 * 60_000), false);
});

test('matinees cost less', () => {
  assert.equal(ticketPrice(evening, 'adult'), 1400);
  assert.equal(ticketPrice(afternoon, 'adult'), 1100);
});

test('the total adds a booking fee to every ticket', () => {
  assert.equal(orderTotal(evening, ['adult', 'child']), 2600);
});

test('placing an order returns a receipt', () => {
  const holds = new Map();
  hold(holds, 'C4', 'ana', 0);
  const { receipt } = placeOrder({ holds, show: evening, seats: ['C4'], types: ['adult'], who: 'ana', now: 1000 });
  assert.match(receipt, /Seats C4/);
  assert.match(receipt, /\$15\.50/);
});

test('the receipt lists seats in order', () => {
  assert.match(receipt({ show: evening, seats: ['C10', 'C4', 'B2'], total: 0 }), /Seats B2, C4, C10/);
});
