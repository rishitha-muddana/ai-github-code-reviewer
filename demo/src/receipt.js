export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

const bySeat = (a, b) => a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1));

export function receipt(order) {
  return [
    order.show.title,
    `Seats ${[...order.seats].sort(bySeat).join(', ')}`,
    `Paid ${money(order.total)}`,
  ].join('\n');
}
