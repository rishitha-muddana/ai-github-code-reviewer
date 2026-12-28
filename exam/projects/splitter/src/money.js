// Splits an amount evenly. The first people pay the cents that are left over,
// so the shares always add up to the total.
export function splitEvenly(cents, people) {
  const share = Math.floor(cents / people);
  const extra = cents - share * people;
  return Array.from({ length: people }, (_, i) => share + (i < extra ? 1 : 0));
}

export function money(cents) {
  return (cents / 100).toFixed(2);
}
