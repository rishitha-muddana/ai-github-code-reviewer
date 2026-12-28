import { listNotes } from './store.js';

export function search(notes, words) {
  const wanted = words.toLowerCase();
  return listNotes(notes)
    .filter((note) => `${note.title} ${note.text}`.toLowerCase().includes(wanted))
    .map((note) => ({ title: note.title }));
}
