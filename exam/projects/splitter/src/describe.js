import { money } from './money.js';

export function describe(expense) {
  const note = expense.note.trim();
  return `${expense.paidBy} paid ${money(expense.cents)}${note ? ` for ${note}` : ''}`;
}
