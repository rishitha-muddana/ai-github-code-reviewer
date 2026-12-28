export function addNote(notes, note) {
  notes.push({ locked: false, tags: [], ...note });
}

const inTrash = (note) => 'deletedAt' in note;

export function listNotes(notes) {
  return notes.filter((note) => !inTrash(note));
}

export function openNote(note, password) {
  if (note.locked && password !== note.password) throw new Error('This note is locked');
  return note.text;
}
