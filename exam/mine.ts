/*
  Bugs in my own live apps. mine.json has what the AI wrote: each bug, its test and its fix.

  This downloads the apps as they were before the fixes, puts every bug through the proof step, and
  saves the results with the code that the page needs to run the tests. Usage: npm run mine
*/
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, posix } from 'node:path';
import { prove, type Commands } from '../src/prove.ts';
import type { Finding } from '../src/types.ts';
import { EXAM, WORK } from './build.ts';

type Test = NonNullable<Finding['test']>;
type Bug = Finding & { test: Test; fixedIn: string; turnedDown?: { why: string; test: Test }[] };
type App = { id: string; name: string; about: string; repo: string; site: string; before: string; testOne: string; testAll: string; bugs: Bug[] };

const apps = JSON.parse(readFileSync(join(EXAM, 'mine.json'), 'utf8')) as App[];

// Browsers can't run TypeScript or guess file endings, so this takes out the types and spells out the names
function plain(file: string, code: string, exists: (path: string) => boolean): { code: string; uses: string[] } {
  const uses: string[] = [];
  const js = file.endsWith('.ts') ? stripTypeScriptTypes(code) : code;
  return {
    uses,
    code: js.replace(/(\bfrom\s*)(['"])(\.[^'"\n]+)\2/g, (_, start: string, mark: string, to: string) => {
      const path = posix.join(posix.dirname(file), to);
      const found = [path, `${path}.ts`].find(exists)!;
      uses.push(found);
      return `${start}${mark}${to}${found.slice(path.length)}${mark}`;
    }),
  };
}

const out = [];
for (const app of apps) {
  const root = join(WORK, app.id);
  if (!existsSync(root)) execFileSync('git', ['clone', '-q', `https://github.com/${app.repo}.git`, root], { stdio: 'inherit' });
  execFileSync('git', ['checkout', '-q', '--force', app.before], { cwd: root });
  if (!existsSync(join(root, 'node_modules'))) execFileSync('npm', ['ci', '--silent', '--ignore-scripts'], { cwd: root, stdio: 'inherit' });

  const commands: Commands = { testOne: app.testOne, testAll: app.testAll, seconds: 120 };
  const exists = (path: string) => existsSync(join(root, path));
  const code: Record<string, string> = {};
  const add = (file: string) => {
    if (file in code) return;
    const one = plain(file, readFileSync(join(root, file), 'utf8'), exists);
    code[file] = one.code;
    one.uses.forEach(add);
  };
  const bugs = [];
  for (const { turnedDown = [], ...bug } of app.bugs) {
    const proof = await prove(root, bug, commands);
    console.log(`${proof.reason === 'proven' ? 'proven' : `NOT PROVEN (${proof.reason})`}  ${app.name}: ${bug.title}`);
    if (proof.reason !== 'proven') process.exitCode = 1;
    const earlier = [];
    for (const { why, test } of turnedDown) {
      const { reason } = await prove(root, { ...bug, test }, commands);
      console.log(`  an earlier test for it was turned down: ${reason}`);
      if (reason === 'proven') process.exitCode = 1;
      earlier.push({ why, test, reason });
    }
    const test = plain(bug.test.file, bug.test.code, exists);
    test.uses.forEach(add);
    const fixed: Record<string, string> = {};
    for (const file of new Set(bug.fix.map((edit) => edit.file))) {
      const edits = bug.fix.filter((edit) => edit.file === file);
      const text = edits.reduce((all, edit) => all.replace(edit.find, () => edit.replace), readFileSync(join(root, file), 'utf8'));
      fixed[file] = plain(file, text, exists).code;
    }
    bugs.push({ ...bug, ...proof, turnedDown: earlier, run: { test: { file: bug.test.file, code: test.code }, fixed } });
  }
  out.push({ ...app, bugs, code });
}
writeFileSync(join(EXAM, '../results/mine.json'), `${JSON.stringify(out, null, 1)}\n`);
const all = out.flatMap((app) => app.bugs);
console.log(`${all.filter((bug) => bug.reason === 'proven').length} of ${all.length} bugs proven, ${all.flatMap((bug) => bug.turnedDown).length} earlier tests turned down`);
