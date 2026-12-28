import { splitEvenly } from './money.js';

// Above zero means the others owe this person. Returns a Map of name to cents.
export function balances(expenses) {
  const totals = new Map();
  const add = (name, cents) => totals.set(name, (totals.get(name) ?? 0) + cents);
  for (const expense of expenses) {
    add(expense.paidBy, expense.cents);
    const shares = expense.shares ?? splitEvenly(expense.cents, expense.people.length);
    expense.people.forEach((name, i) => add(name, -shares[i]));
  }
  return totals;
}
