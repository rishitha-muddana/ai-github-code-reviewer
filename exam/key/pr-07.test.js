import test from 'node:test';
import assert from 'node:assert/strict';
import { placeOrder } from '../src/orders.js';

test('the first seat picked still opens the gate', () => {
  const holds = new Map([['C4', { who: 'ana', since: 0 }], ['B2', { who: 'ana', since: 0 }]]);
  const show = { id: 'S1', title: 'Paper Moon', starts: '19:30' };
  const { gateCode } = placeOrder({ holds, show, seats: ['C4', 'B2'], types: ['adult', 'adult'], who: 'ana', now: 1000 });
  assert.equal(gateCode, 'S1-C4');
});
