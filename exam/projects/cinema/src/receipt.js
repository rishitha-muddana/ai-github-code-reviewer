export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function receipt(order) {
  return [
    order.show.title,
    `Seats ${order.seats.join(', ')}`,
    `Paid ${money(order.total)}`,
  ].join('\n');
}
