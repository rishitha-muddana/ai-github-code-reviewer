/*
  Lets an AI take the exam without an API key, from any chat or coding tool.

    node exam/ask.ts <folder>            writes the questions for both versions
    node look.ts <job> list|read|search  what the AI can use while it answers (the same tools as the real thing)
    node exam/ask.ts --collect <folder> <run>  checks the answers and saves them in results/

  The folder has no answer key in it and the pull requests don't have their exam numbers.
*/
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswer } from '../src/answer.ts';
import { Look } from '../src/look.ts';
import { describePull, INSTRUCTIONS, SCHEMA } from '../src/prompt.ts';
import { readPull } from '../src/pull.ts';
import type { Answer } from '../src/types.ts';
import { build, change, EXAM, ids, WORK } from './build.ts';

const collect = process.argv[2] === '--collect';
const room = process.argv[collect ? 3 : 2];
const run = process.argv[collect ? 4 : 3] ?? '1';
const results = join(EXAM, '../results');

// One pull request from each project in every batch, so nobody learns a project from its other changes
const BATCH = 6;
const jobs = ids.map((id, i) => ({ id, batch: Math.floor(i / BATCH) + 1, job: `job-${(i % BATCH) + 1}` }));

if (collect) {
  for (const { id, batch, job } of jobs) {
    const january = join(room, `a${batch}`, `${job}.answer.md`);
    if (existsSync(january)) {
      mkdirSync(join(results, `january-${run}`), { recursive: true });
      writeFileSync(join(results, `january-${run}`, `${id}.md`), readFileSync(january, 'utf8').trim() + '\n');
    }

    const place = join(room, `b${batch}`, job);
    const findings = readAnswer(readFileSync(join(place, 'answer.json'), 'utf8'));
    const { shown } = JSON.parse(readFileSync(join(place, 'shown.json'), 'utf8')) as { shown: string[] };
    const log = existsSync(join(place, 'looked.txt')) ? readFileSync(join(place, 'looked.txt'), 'utf8').trim().split('\n') : [];
    const opened = new Set([...shown, ...log.filter((line) => line.startsWith('read ')).map((line) => line.split(' ')[1])]);
    const files = readPull(join(WORK, id), 'main', 'change', '', '').files;
    const answer: Answer = {
      model: 'Claude Opus 5.6', findings,
      notRead: files.filter((file) => file.status !== 'deleted' && !opened.has(file.path)).map((file) => file.path),
    };
    mkdirSync(join(results, `new-${run}`), { recursive: true });
    writeFileSync(join(results, `new-${run}`, `${id}.json`), JSON.stringify({ ...answer, looks: log.length }, null, 2) + '\n');
  }
  console.log(`Saved run ${run}`);
} else {
  rmSync(room, { recursive: true, force: true });
  for (const { id, batch, job } of jobs) {
    const january = join(room, `a${batch}`);
    mkdirSync(january, { recursive: true });
    writeFileSync(join(january, `${job}.txt`), readFileSync(join(WORK, 'january', `${id}.txt`), 'utf8').replace(/#\d+/, '#1'));

    const root = build(id);
    const { title, description } = change(id);
    const look = new Look(root);
    const message = describePull(readPull(root, 'main', 'change', title, description), look, 'node --test {file}');
    const place = join(room, `b${batch}`, job);
    cpSync(root, join(place, 'code'), { recursive: true, filter: (path) => !path.endsWith('.git') });
    writeFileSync(join(place, 'ask.md'), `[instructions]\n${INSTRUCTIONS}\n\n[message]\n${message}\n\n[answer format, as a JSON schema]\n${JSON.stringify(SCHEMA)}\n`);
    writeFileSync(join(place, 'shown.json'), JSON.stringify({ shown: [...look.opened] }));
  }
  for (const batch of new Set(jobs.map((one) => one.batch))) {
    for (const file of ['src/look.ts', 'src/paths.ts']) cpSync(join(EXAM, '..', file), join(room, `b${batch}`, 'tools', file.slice(4)));
    cpSync(join(EXAM, 'look.ts'), join(room, `b${batch}`, 'look.ts'));
  }
  console.log(`${jobs.length} questions for each version in ${room}`);
}
