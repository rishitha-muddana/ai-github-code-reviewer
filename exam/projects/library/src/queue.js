export function join(book, reader) {
  book.queue.push({ reader });
}

// Takes the next reader out of the queue and returns them
export function nextReader(book) {
  return book.queue.shift()?.reader ?? null;
}
