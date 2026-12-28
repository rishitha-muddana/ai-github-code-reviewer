import test from 'node:test';
import assert from 'node:assert/strict';
import { addNote, listNotes, openNote } from '../src/store.js';
import { moveToTrash, trash } from '../src/trash.js';
import { search } from '../src/search.js';
import { page } from '../src/pages.js';
import { Cache } from '../src/cache.js';

test('locked notes need the password', () => {
  const note = { text: 'secret', locked: true, password: 'plum' };
  assert.throws(() => openNote(note, 'pear'), /locked/);
  assert.equal(openNote(note, 'plum'), 'secret');
});

test('deleted notes leave the list', () => {
  const notes = [];
  addNote(notes, { title: 'Milk', text: '' });
  moveToTrash(notes[0], 1000);
  assert.equal(listNotes(notes).length, 0);
  assert.equal(trash(notes).length, 1);
});

test('search looks in titles and text', () => {
  const notes = [];
  addNote(notes, { title: 'Shopping', text: 'milk and eggs' });
  addNote(notes, { title: 'Work', text: 'call Sam' });
  assert.deepEqual(search(notes, 'MILK').map((found) => found.title), ['Shopping']);
});

test('shows the first page', () => {
  const notes = Array.from({ length: 50 }, (_, i) => i);
  assert.equal(page(notes, 0).length, 20);
  assert.equal(page(notes, 0)[0], 0);
});

test('the cache forgets old notes', () => {
  const cache = new Cache(2);
  cache.set('a', 1);
  cache.set('b', 2);
  cache.set('c', 3);
  assert.equal(cache.get('a'), undefined);
  assert.equal(cache.get('c'), 3);
});
