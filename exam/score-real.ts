/*
  Puts the real-bug results together in results/real.json.
  These were read by hand, because nothing from these projects was run. A version found the bug only
  if it described the same problem the project fixed later. "asks" means it told someone to check.
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXAM } from './build.ts';

type Found = 'yes' | 'asks' | 'no';
type Real = { id: string; round: number; repo: string; change: string; changed: string; fix: string; fixed: string; file: string; what: string };
type Read = { january: { found: Found; says: string; quote: string }; now: { found: 'yes' | 'no'; says: string } };

const load = <T>(file: string) => JSON.parse(readFileSync(join(EXAM, file), 'utf8')) as T;
const read = load<Record<string, Read>>('real-read.json');
const changes = load<Real[]>('real.json').map((one) => {
  const review = readFileSync(join(EXAM, `../results/real/${one.id}.january.md`), 'utf8');
  if (!review.includes(read[one.id].january.quote)) throw new Error(`${one.id}: that quote isn't in the review`);
  return { ...one, ...read[one.id] };
});
const count = (some: typeof changes) => ({
  bugs: some.length,
  january: { found: some.filter((one) => one.january.found === 'yes').length, asked: some.filter((one) => one.january.found === 'asks').length },
  now: { found: some.filter((one) => one.now.found === 'yes').length },
  either: some.filter((one) => one.january.found === 'yes' || one.now.found === 'yes').length,
});
const summary = { ...count(changes), rounds: [1, 2].map((round) => count(changes.filter((one) => one.round === round))) };
writeFileSync(join(EXAM, '../results/real.json'), JSON.stringify({ summary, changes }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
