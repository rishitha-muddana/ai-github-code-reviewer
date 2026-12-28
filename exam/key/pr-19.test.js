import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketPrice } from '../src/prices.js';

test('a 17:00 show is full price', () => {
  assert.equal(ticketPrice({ starts: '17:00' }, 'adult'), 1400);
  assert.equal(ticketPrice({ starts: '16:59' }, 'adult'), 1100);
});
