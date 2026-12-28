import test from 'node:test';
import assert from 'node:assert/strict';
import { join, nextReader, pause } from '../src/queue.js';

test('a paused reader keeps their place', () => {
  const book = { queue: [] };
  join(book, 'ana');
  join(book, 'ben');
  pause(book, 'ana');
  assert.equal(nextReader(book), 'ben');
  assert.deepEqual(book.queue.map((waiting) => waiting.reader), ['ana']);
});
