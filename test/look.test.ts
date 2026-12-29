import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build } from '../exam/build.ts';
import { Look } from '../src/look.ts';
import { describePull, fingerprint } from '../src/prompt.ts';
import { readPull } from '../src/pull.ts';

const place = () => mkdtempSync(join(tmpdir(), 'look-'));

test('reads, lists and searches the project', () => {
  const look = new Look(build('pr-01', place()));
  assert.match(look.list(), /src\/countdown\.js/);
  assert.match(look.read('src/holds.js'), /^2 {2}export const HOLD_LENGTH/m);
  assert.match(look.search('HOLD_LENGTH'), /src\/countdown\.js:5/);
  assert.equal(look.search('nothing like this'), 'Nothing found');
});

test('never reads outside the project', () => {
  const root = place();
  writeFileSync(join(root, 'ok.txt'), 'fine');
  symlinkSync('/etc/passwd', join(root, 'link.txt'));
  symlinkSync('/etc', join(root, 'folder'));
  const look = new Look(root);
  for (const file of ['link.txt', 'folder/passwd', '/etc/passwd', '../../etc/passwd', '.git/config', 'a\0b']) {
    assert.match(look.read(file), /^Can't open/, file);
  }
  assert.equal(look.list(), 'ok.txt');
  assert.equal(look.search('root:'), 'Nothing found');
});

test('a big change: nothing is left out without saying so', () => {
  // January's version stopped after 12,000 characters. The bug in pr-19 comes after 18,000.
  const root = build('pr-19', place());
  const pull = readPull(root, 'main', 'change', 'Add the spring shows', '');
  const look = new Look(root);
  const message = describePull(pull, look, 'node --test {file}');
  assert.match(message, /starts <= '17:00'/);
  assert.match(message, /more characters\. Use read_file|spring\.json/);
});

test('sees every file, not just the first 30', () => {
  const root = build('pr-09', place());
  const pull = readPull(root, 'main', 'change', '', '');
  assert.equal(pull.files.length, 34);
  assert.match(describePull(pull, new Look(root), ''), /needsCustomsForm/);
});

test('a saved answer is found again after the description changes, but not after the code does', () => {
  const root = build('pr-07', place());
  const first = readPull(root, 'main', 'change', 'List seats in order', '');
  const edited = readPull(root, 'main', 'change', 'List seats in order', 'More words, added by a bot');
  assert.equal(fingerprint(first, 'node --test'), fingerprint(edited, 'node --test'));
  edited.files[0].patch += '\n+more code';
  assert.notEqual(fingerprint(first, 'node --test'), fingerprint(edited, 'node --test'));
});

test('a file that does not fit counts as not read until the AI opens it', () => {
  const root = build('pr-06', place());
  const pull = readPull(root, 'main', 'change', '', '');
  pull.files[0].patch = 'x'.repeat(25_000);
  const look = new Look(root);
  assert.match(describePull(pull, look, ''), /Cut here\. 5000 more characters/);
  assert.equal(look.opened.has(pull.files[0].path), false);
  look.read(pull.files[0].path);
  assert.equal(look.opened.has(pull.files[0].path), true);
});

test('names changed files outside the project', () => {
  const root = build('pr-06', place());
  const { files, outside } = readPull(join(root, 'src'), 'main', 'change', '', '');
  assert.deepEqual(files.map((file) => file.path), ['pages.js']);
  assert.deepEqual(outside, ['test/notes.test.js']);
});

test('a renamed file shows what changed in it, not the whole file', () => {
  const root = place();
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', '-c', 'commit.gpgsign=false', ...args], { cwd: root });
  const code = (last: string) => Array.from({ length: 30 }, (_, i) => `const line${i} = ${i};\n`).join('') + last;
  git('init', '-qb', 'main');
  writeFileSync(join(root, 'old.js'), code('const size = 1;\n'));
  git('add', '.'); git('commit', '-qm', 'one'); git('checkout', '-qb', 'change'); git('mv', 'old.js', 'new.js');
  writeFileSync(join(root, 'new.js'), code('const size = 2;\n'));
  git('commit', '-qam', 'two');
  const [file, ...more] = readPull(root, 'main', 'change', '', '').files;
  assert.deepEqual([file.path, file.status, more.length], ['new.js', 'renamed', 0]);
  assert.match(file.patch, /-const size = 1;\n\+const size = 2;/);
  assert.doesNotMatch(file.patch, /line3 /);
});

test('./src/a.js and src/a.js are the same file', () => {
  const look = new Look(build('pr-01', place()));
  look.read('./src/holds.js');
  assert.ok(look.opened.has('src/holds.js'));
});
