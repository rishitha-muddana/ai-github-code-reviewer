import test from 'node:test';
import assert from 'node:assert/strict';
import { splitByPercent } from '../src/money.js';

test('percentage shares add up to the total', () => {
  for (const [cents, percents] of [[100, [33.3, 33.3, 33.4]], [101, [50, 50]], [999, [25, 25, 25, 25]]]) {
    assert.equal(splitByPercent(cents, percents).reduce((a, b) => a + b, 0), cents);
  }
});
