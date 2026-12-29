/*
  Bugs in my own live apps. mine.json has what the AI wrote: each bug, its test and its fix.

  This downloads the apps as they were before the fixes, puts every bug through the proof step, and
  saves the results with the code that the page needs to run the tests. Usage: npm run mine
*/
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, posix } from 'node:path';
import { prove, type Commands } from '../src/prove.ts';
import type { Finding, Proof } from '../src/types.ts';
import { EXAM, WORK } from './build.ts';

type Test = NonNullable<Finding['test']>;
// `turnedDown` has earlier tries, with the test or the fix that didn't work. `saved` is what happened, in words,
// for a test that can't run in a browser.
type Bug = Finding & { test: Test; fixedIn: string; turnedDown?: { why: string; test?: Test; fix?: Finding['fix'] }[]; saved?: { note: string; before: string; after: string } };
type App = {
  id: string; name: string; about: string; repo: string; site: string; before: string; testOne: string; testAll: string; bugs: Bug[];
  // A command that works when the app's tests can run here, and what to install when it doesn't
  needs?: [string, string];
};

const apps = JSON.parse(readFileSync(join(EXAM, 'mine.json'), 'utf8')) as App[];
type Shown = Bug & Proof & { turnedDown: { why: string; reason: string }[]; run?: { test: Test; fixed: Record<string, string> } };
type Result = Omit<App, 'bugs'> & { bugs: Shown[]; code: Record<string, string> };
const RESULTS = join(EXAM, '../results/mine.json');
const last = JSON.parse(readFileSync(RESULTS, 'utf8')) as Result[];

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

const out: Result[] = [];
for (const app of apps) {
  if (app.needs && spawnSync('sh', ['-c', app.needs[0]]).status !== 0) {
    console.log(`skipped  ${app.name}: it needs ${app.needs[1]}. Its last result stays.`);
    out.push(...last.filter((one) => one.id === app.id));
    continue;
  }
  const root = join(WORK, app.id);
  if (!existsSync(root)) execFileSync('git', ['clone', '-q', `https://github.com/${app.repo}.git`, root], { stdio: 'inherit' });
  execFileSync('git', ['checkout', '-q', '--force', app.before], { cwd: root });
  if (existsSync(join(root, 'package.json')) && !existsSync(join(root, 'node_modules'))) execFileSync('npm', ['ci', '--silent', '--ignore-scripts'], { cwd: root, stdio: 'inherit' });

  const commands: Commands = { testOne: app.testOne, testAll: app.testAll, seconds: 120 };
  const exists = (path: string) => existsSync(join(root, path));
  const code: Record<string, string> = {};
  const add = (file: string) => {
    if (file in code) return;
    const one = plain(file, readFileSync(join(root, file), 'utf8'), exists);
    code[file] = one.code;
    one.uses.forEach(add);
  };
  const bugs: Result['bugs'] = [];
  for (const { turnedDown = [], ...bug } of app.bugs) {
    const proof = await prove(root, bug, commands);
    console.log(`${proof.reason === 'proven' ? 'proven' : `NOT PROVEN (${proof.reason})`}  ${app.name}: ${bug.title}`);
    if (proof.reason !== 'proven') process.exitCode = 1;
    const earlier = [];
    for (const { why, ...changed } of turnedDown) {
      const { reason } = await prove(root, { ...bug, ...changed }, commands);
      console.log(`  an earlier try for it was turned down: ${reason}`);
      if (reason === 'proven') process.exitCode = 1;
      earlier.push({ why, ...changed, reason });
    }
    if (bug.saved) {
      bugs.push({ ...bug, ...proof, turnedDown: earlier });
      continue;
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
writeFileSync(RESULTS, `${JSON.stringify(out, null, 1)}\n`);
const all = out.flatMap((app) => app.bugs);
console.log(`${all.filter((bug) => bug.reason === 'proven').length} of ${all.length} bugs proven, ${all.flatMap((bug) => bug.turnedDown).length} earlier tries turned down`);
