import test from 'node:test';
import assert from 'node:assert/strict';
import { page } from '../src/pages.js';

test('the second page has the next notes', () => {
  const notes = Array.from({ length: 50 }, (_, i) => i);
  assert.deepEqual(page(notes, 1, 3), [3, 4, 5]);
  assert.equal(page(notes, 1).length, 20);
});
