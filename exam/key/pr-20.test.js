import test from 'node:test';
import assert from 'node:assert/strict';
import { reminderText } from '../src/reminders.js';

test('names the right day in Chicago', () => {
  process.env.TZ = 'America/Chicago';
  assert.match(reminderText({ due: '2026-03-05' }), /Thursday, March 5/);
});
