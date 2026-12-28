import test from 'node:test';
import assert from 'node:assert/strict';
import { listNotes } from '../src/store.js';
import { moveToTrash, restore } from '../src/trash.js';

test('a restored note is back in the list', () => {
  const note = { title: 'Milk', text: '' };
  moveToTrash(note, 1000);
  restore(note);
  assert.equal(listNotes([note]).length, 1);
});
