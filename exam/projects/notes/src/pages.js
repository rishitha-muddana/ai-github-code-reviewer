const PAGE_SIZE = 20;

export function page(notes, number) {
  const start = number * PAGE_SIZE;
  return notes.slice(start, start + PAGE_SIZE);
}
