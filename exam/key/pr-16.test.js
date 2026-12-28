import test from 'node:test';
import assert from 'node:assert/strict';
import { tellClass } from '../src/messages.js';

test('returns how many messages were sent', async () => {
  const gymClass = { people: [{ email: 'ana@example.com' }, { email: 'ben@example.com' }] };
  assert.equal(await tellClass({ send: async () => {} }, gymClass, 'Moved to room 2'), 2);
});
