import test from 'node:test';
import assert from 'node:assert/strict';
import { addEvent, summary } from '../src/tracking.js';

test('lists a parcel that is still on its way', () => {
  const parcel = { code: 'P-3', events: [] };
  addEvent(parcel, 'collected', '2026-03-01T09:00Z');
  assert.match(summary(parcel), /P-3: collected/);
});
