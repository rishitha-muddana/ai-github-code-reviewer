import test from 'node:test';
import assert from 'node:assert/strict';
import { needsCustomsForm } from '../src/customs.js';

test('domestic parcels never need a customs form', () => {
  assert.equal(needsCustomsForm('US', 'US'), false);
  assert.equal(needsCustomsForm('GB', 'GB'), false);
  assert.equal(needsCustomsForm('GB', 'FR'), true);
});
