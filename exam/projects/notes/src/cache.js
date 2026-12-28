// Keeps the last few opened notes in memory
export class Cache {
  constructor(size) {
    this.size = size;
    this.items = new Map();
  }

  get(key) {
    return this.items.get(key);
  }

  set(key, value) {
    this.items.set(key, value);
    if (this.items.size > this.size) this.items.delete(this.items.keys().next().value);
  }
}
