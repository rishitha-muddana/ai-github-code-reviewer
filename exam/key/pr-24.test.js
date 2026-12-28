import test from 'node:test';
import assert from 'node:assert/strict';
import { addNote } from '../src/store.js';
import { search } from '../src/search.js';

test('locked notes keep their text private', () => {
  const notes = [];
  addNote(notes, { title: 'Bank', text: 'my pin is 4821', locked: true, password: 'plum' });
  const found = search(notes, 'bank');
  assert.equal(found.length, 1);
  assert.doesNotMatch(JSON.stringify(found), /4821/);
});
