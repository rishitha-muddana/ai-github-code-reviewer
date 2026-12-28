import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBankFile } from '../src/import.js';

test('reads amounts over a thousand', () => {
  const rows = readBankFile(readFileSync(new URL('../samples/northbank.csv', import.meta.url), 'utf8'));
  assert.equal(rows[0].cents, 128450);
});
