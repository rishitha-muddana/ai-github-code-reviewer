// Proves the answer key is right, before it's used to judge anything.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyFix, run } from '../src/prove.ts';
import { build, change, ids, key, keyTest } from './build.ts';

let wrong = 0;
const check = (id: string, ok: boolean, what: string) => {
  if (!ok) { wrong++; console.log(`${id}: ${what}`); }
};

for (const id of ids) {
  const root = build(id);
  check(id, (await run('npm test', root, 60)).ok, "the author's own tests should pass");
  const answer = key(id);
  if (!answer.bug) continue;
  mkdirSync(join(root, 'test'), { recursive: true });
  writeFileSync(join(root, 'test/key.test.js'), keyTest(id));
  const test = 'node --test test/key.test.js';
  check(id, !(await run(test, root, 60)).ok, 'the bug should make the key test fail');
  check(id, applyFix(root, answer.fix!), 'the fix should match the code');
  const fixed = await run(test, root, 60);
  check(id, fixed.ok, `the key test should pass once it's fixed\n${fixed.output}`);
  check(id, (await run('npm test', root, 60)).ok, 'every test should pass once it is fixed');
}

const bugs = ids.filter((id) => key(id).bug).length;
console.log(wrong ? `${wrong} problems` : `The key is right: ${bugs} bugs, ${ids.length - bugs} clean changes, ${new Set(ids.map((id) => change(id).project)).size} projects`);
process.exitCode = wrong ? 1 : 0;
