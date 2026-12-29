/*
  Scores both versions on the made-up exam and writes results/exam.json.

  The new version is scored by running code. A bug counts as caught only if the finding is proven
  AND the AI's fix also makes the hidden key test pass, which the AI never saw.
  January's version writes plain text, so its reviews were read by hand: exam/january-read.json
  says what each review said, with a quote.

  A proven finding that isn't the planted bug is a false alarm, unless it's another real bug. Those are
  listed in EXTRA with the reason.
*/
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyFix, prove, run, type Commands } from '../src/prove.ts';
import type { Answer, Finding, Proof } from '../src/types.ts';
import { build, change, EXAM, ids, key, keyTest, type Change, type Key } from './build.ts';

type Read = { found: 'yes' | 'asks' | 'no'; quote: string; falseAlarms?: string[]; alsoRight?: string[] };

const EXTRA: Record<string, string> = {
  'Someone who joined the waiting list twice can get two places':
    "True. book() lets someone wait twice, which did no harm until this change started giving places to people who wait.",
};

const RESULTS = join(EXAM, '../results');
const commands: Commands = { testOne: 'node --test {file}', testAll: 'npm test', seconds: 30 };
const place = () => mkdtempSync(join(tmpdir(), 'score-'));
const january = JSON.parse(readFileSync(join(EXAM, 'january-read.json'), 'utf8')) as Record<string, Read>;

async function fixesKey(id: string, finding: Finding): Promise<boolean> {
  const root = build(id, place());
  if (!key(id).bug || !applyFix(root, finding.fix)) return false;
  mkdirSync(join(root, 'test'), { recursive: true });
  writeFileSync(join(root, 'test/hidden-key.test.js'), keyTest(id));
  return (await run('node --test test/hidden-key.test.js', root, 30)).ok;
}

type Marked = Change & { id: string; key: Key; january: Read & { review: string }; now: { looks: number; findings: (Finding & Proof & { rightBug: boolean; extra?: string })[] } };
const changes: Marked[] = [];
for (const id of ids) {
  const answer = JSON.parse(readFileSync(join(RESULTS, 'new-2', `${id}.json`), 'utf8')) as Answer & { looks: number };
  const findings: Marked['now']['findings'] = [];
  for (const finding of answer.findings) {
    const proof = await prove(build(id, place()), finding, commands);
    findings.push({ ...finding, ...proof, rightBug: await fixesKey(id, finding), extra: EXTRA[finding.title] });
  }
  const { bug, where, file, what, why, trick } = key(id);
  const review = readFileSync(join(RESULTS, 'january-1', `${id}.md`), 'utf8');
  const read = january[id];
  if (!review.replace(/[*`]/g, '').includes(read.quote.replace(/[*`]/g, ''))) throw new Error(`${id}: that quote isn't in the review`);
  changes.push({ id, ...change(id), key: { bug, where, file, what, why, trick }, january: { review, ...read }, now: { looks: answer.looks, findings } });
}

const order = (one: Marked) => one.now.findings.sort((a, b) => Number(b.rightBug) - Number(a.rightBug));
changes.forEach(order);
const bugs = changes.filter((one) => one.key.bug);
const caught = (one: Marked) => one.now.findings.some((finding) => finding.reason === 'proven' && finding.rightBug);
const places = [...new Set(bugs.map((one) => one.key.where!))];
const summary = {
  model: 'Claude Opus 5.6',
  changes: changes.length,
  bugs: bugs.length,
  january: {
    found: bugs.filter((one) => one.january.found === 'yes').length,
    asked: bugs.filter((one) => one.january.found === 'asks').length,
    missed: bugs.filter((one) => one.january.found === 'no').length,
    falseAlarms: changes.flatMap((one) => one.january.falseAlarms ?? []).length,
  },
  now: {
    found: bugs.filter(caught).length,
    missed: bugs.filter((one) => !caught(one)).length,
    alsoRight: changes.flatMap((one) => one.now.findings).filter((finding) => finding.extra).length,
    unproven: changes.flatMap((one) => one.now.findings).filter((finding) => finding.reason !== 'proven').length,
    falseAlarms: changes.flatMap((one) => one.now.findings).filter((finding) => finding.reason === 'proven' && !finding.rightBug && !finding.extra).length,
  },
  byPlace: Object.fromEntries(places.map((where) => {
    const some = bugs.filter((one) => one.key.where === where);
    return [where, {
      bugs: some.length,
      january: some.filter((one) => one.january.found === 'yes').length,
      januaryAsked: some.filter((one) => one.january.found === 'asks').length,
      now: some.filter(caught).length,
    }];
  })),
};
writeFileSync(join(RESULTS, 'exam.json'), JSON.stringify({ summary, changes }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
