/*
  The second exam: real changes from open-source projects. Each one added a bug that the
  project fixed in November or December 2026, after the AI's training ended. exam/real.json has the links.

    node exam/real.ts <folder> <round>            downloads the changes and writes the questions
    node exam/real.ts --collect <folder> <round>  saves the answers in results/real/

  Round 1 was used to improve the instructions, so round 2 has changes nobody had looked at before.

  Nothing from these projects is installed or run, so findings are compared with the real fix by
  hand and the proof step isn't tested here.
*/
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswer } from '../src/answer.ts';
import { Look } from '../src/look.ts';
import { describePull, INSTRUCTIONS, SCHEMA } from '../src/prompt.ts';
import { readPull } from '../src/pull.ts';
import { EXAM, WORK } from './build.ts';

type Real = { round: number; id: string; repo: string; change: string; testOne: string };
const collect = process.argv[2] === '--collect';
const [room, round = '1'] = process.argv.slice(collect ? 3 : 2);
const all = (JSON.parse(readFileSync(join(EXAM, 'real.json'), 'utf8')) as Real[]).filter((one) => one.round === Number(round));
const results = join(EXAM, '../results/real');
const place = (i: number) => join(room, `b${Math.floor(i / 2) + 1}`, `job-${(i % 2) + 1}`);

if (collect) {
  mkdirSync(results, { recursive: true });
  for (const [i, { id }] of all.entries()) {
    writeFileSync(join(results, `${id}.january.md`), readFileSync(join(room, 'a1', `job-${i + 1}.answer.md`), 'utf8').trim() + '\n');
    const looks = readFileSync(join(place(i), 'looked.txt'), 'utf8').trim().split('\n').length;
    writeFileSync(join(results, `${id}.new.json`), JSON.stringify({ model: 'Claude Opus 5.6', looks, findings: readAnswer(readFileSync(join(place(i), 'answer.json'), 'utf8')) }, null, 2) + '\n');
  }
  console.log(`Saved ${all.length}`);
} else {
  const patches = join(WORK, 'real-changes');
  rmSync(patches, { recursive: true, force: true });
  mkdirSync(patches, { recursive: true });
  rmSync(room, { recursive: true, force: true });
  mkdirSync(join(room, 'a1'), { recursive: true });
  for (const [i, { id, repo, change, testOne }] of all.entries()) {
    const root = join(WORK, 'real', id);
    rmSync(root, { recursive: true, force: true });
    mkdirSync(root, { recursive: true });
    const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 100_000_000 });
    git('init', '-q');
    git('fetch', '-q', '--depth', '2', `https://github.com/${repo}`, change);
    git('checkout', '-q', 'FETCH_HEAD');
    const [title, ...rest] = git('log', '-1', '--format=%B').trim().split('\n');
    const pull = readPull(root, 'HEAD^', 'HEAD', title, rest.join('\n').trim());
    writeFileSync(join(patches, `${id}.patch`), git('diff', '--no-color', 'HEAD^', 'HEAD'));
    writeFileSync(join(patches, `${id}.json`), JSON.stringify({ project: repo.split('/')[1], title }));

    const look = new Look(root);
    const message = describePull(pull, look, testOne);
    cpSync(root, join(place(i), 'code'), { recursive: true, filter: (path) => !path.endsWith('/.git') });
    writeFileSync(join(place(i), 'ask.md'), `[instructions]\n${INSTRUCTIONS}\n\n[message]\n${message}\n\n[answer format, as a JSON schema]\n${JSON.stringify(SCHEMA)}\n`);
    writeFileSync(join(place(i), 'shown.json'), JSON.stringify({ shown: [...look.opened] }));
    const tools = join(room, `b${Math.floor(i / 2) + 1}`);
    for (const file of ['look.ts', 'paths.ts']) cpSync(join(EXAM, '../src', file), join(tools, 'tools', file));
    cpSync(join(EXAM, 'look.ts'), join(tools, 'look.ts'));
  }
  execFileSync('node', [join(EXAM, 'january.cjs'), 'real']);
  for (const [i, { id }] of all.entries()) cpSync(join(WORK, 'january-real', `${id}.txt`), join(room, 'a1', `job-${i + 1}.txt`));
  console.log(`${all.length} questions for each version in ${room}`);
}
