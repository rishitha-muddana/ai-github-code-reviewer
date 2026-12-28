export function moveToTrash(note, now) {
  note.deletedAt = now;
}

export function trash(notes) {
  return notes.filter((note) => note.deletedAt);
}
