import test from 'node:test';
import assert from 'node:assert/strict';
import { timeLeft } from '../src/countdown.js';

test('the timer starts at 10 minutes', () => {
  assert.equal(timeLeft({ since: 0 }, 0), '10:00');
  assert.equal(timeLeft({ since: 0 }, 90_000), '8:30');
});
