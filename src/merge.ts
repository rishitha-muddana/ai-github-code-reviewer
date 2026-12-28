import type { Answer, Proof, Remembered } from './types.ts';
import type { Run } from './prove.ts';

/*
  Joins what the last comment said with what was found this time.
  Old bugs aren't judged again by the AI. Their tests are, so "fixed" means the test passes.
*/
export function merge(older: Remembered[], olderNow: Run[], answer: Answer | null, proofs: Proof[], head: string): Remembered[] {
  const repeated = new Set(proofs.map((proof) => proof.repeats));
  const proven = older.filter((one) => one.reason === 'proven');
  const kept = proven.flatMap((one, i): Remembered[] => {
    const now = olderNow[i];
    if (now?.ok) return [{ ...one, fixedIn: one.fixedIn ?? head }];
    if (repeated.has(i)) return [];
    return [{ ...one, fixedIn: undefined, output: now?.output.trim().slice(-4000) || one.output }];
  });
  if (!answer) return [...kept, ...older.filter((one) => one.reason !== 'proven')];
  const found = answer.findings.map((finding, i) => ({ ...finding, reason: proofs[i].reason, output: proofs[i].output }));
  return [...kept, ...found];
}
