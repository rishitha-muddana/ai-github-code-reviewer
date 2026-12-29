import assert from 'node:assert/strict';
import test from 'node:test';
import { fence, plain, writeComment, type Shown } from '../src/comment.ts';
import { recall, remember } from '../src/memory.ts';
import { merge } from '../src/merge.ts';
import type { Answer, Finding, Remembered } from '../src/types.ts';

const finding = (title = 'Wrong page'): Finding => ({
  title, file: 'src/pages.js', line: 2, why: 'It stops too early.',
  test: { file: 'test/p.test.js', code: 'test()' }, fix: [{ file: 'src/pages.js', find: 'a', replace: 'b' }],
});
const known = (title?: string, more: Partial<Remembered> = {}): Remembered => ({ ...finding(title), reason: 'proven', output: 'not ok', ...more });
const answer = (findings: Finding[], notRead: string[] = []): Answer => ({ model: 'some-model', findings, notRead });
const shown = (more: Partial<Shown> = {}): Shown => ({ repo: 'o/r', folder: '.', head: 'abcdef1234', changed: 2, findings: [], answer: answer([]), ...more });

test('says when nothing is wrong', () => {
  assert.match(writeComment(shown()), /\*\*No bugs found\.\*\*/);
});

test('shows a proven bug with its test and fix', () => {
  const text = writeComment(shown({ findings: [known()] }));
  assert.match(text, /1 bug, with a test that fails/);
  assert.match(text, /blob\/abcdef1234\/src\/pages\.js#L2/);
  assert.match(text, /- a\n\+ b/);
});

test('links to the right file when the project is in a folder', () => {
  assert.match(writeComment(shown({ folder: 'apps/web', findings: [known()] })), /blob\/abcdef1234\/apps\/web\/src\/pages\.js#L2/);
});

test('keeps unproven ones apart and says why', () => {
  const text = writeComment(shown({ findings: [known('Maybe', { reason: 'breaks-tests' })] }));
  assert.match(text, /No proven bugs/);
  assert.match(text, /#### Not proven[\s\S]*breaks the project's own tests/);
});

test('shows a suspicion that has no test, marked as not proven', () => {
  const text = writeComment(shown({ findings: [known('Leaks memory', { test: null, fix: [], reason: 'no-test' })] }));
  assert.match(text, /No proven bugs[\s\S]*Not proven[\s\S]*Leaks memory[\s\S]*a short test can't show this/);
  assert.equal(recall(text)[0].test, null);
});

test('names the files the AI never opened', () => {
  assert.match(writeComment(shown({ answer: answer([], ['data/big.json']) })), /Not reviewed:\*\* `data\/big\.json`/);
});

test("text from the AI can't ping people, load pictures or hide things", () => {
  const text = plain('Hi @octocat <!-- hidden --> ![x](https://evil.example/?key=1) [click](https://evil.example)');
  assert.doesNotMatch(text, /@|<|!\[|https?:/);
  assert.match(fence('```\nescape\n```'), /^````\n/);
});

test('the comment remembers its findings', () => {
  const findings = [known(), known('Other', { reason: 'random' })];
  assert.deepEqual(recall(`words ${remember(findings)} words`), findings);
  assert.deepEqual(recall('<!-- memory:nonsense -->'), []);
  assert.deepEqual(recall('no memory here'), []);
});

test('a bug is fixed when its test passes', () => {
  const [one] = merge([known()], [{ ok: true, output: '' }], null, [], 'newhead');
  assert.equal(one.fixedIn, 'newhead');
  assert.match(writeComment(shown({ findings: [one], answer: null })), /The bug is fixed[\s\S]*~~Wrong page~~/);
});

test('a bug that comes back is open again', () => {
  const [one] = merge([known('Wrong page', { fixedIn: 'old' })], [{ ok: false, output: 'not ok' }], null, [], 'new');
  assert.equal(one.fixedIn, undefined);
});

test('the same bug found twice is shown once', () => {
  const found = merge([known('Old words')], [{ ok: false, output: '' }], answer([finding('New words')]), [{ reason: 'proven', output: '', repeats: 0 }], 'h');
  assert.deepEqual(found.map((one) => one.title), ['New words']);
});

test("when the AI can't be reached, earlier findings stay", () => {
  // January's version replaced the whole review with an error message
  const found = merge([known(), known('Maybe', { reason: 'random' })], [{ ok: false, output: '' }], null, [], 'h');
  assert.equal(found.length, 2);
  assert.match(writeComment(shown({ findings: found, answer: null, note: "The AI couldn't be reached" })), /Wrong page[\s\S]*couldn't be reached/);
});

test('fits in a GitHub comment', () => {
  const big = Array.from({ length: 5 }, (_, i) => known(`Bug ${i}`, { output: Array.from({ length: 400 }, () => Math.random()).join('') }));
  assert.ok(writeComment(shown({ findings: big })).length <= 65_000);
});

test('a long review still remembers every bug', () => {
  const many = Array.from({ length: 12 }, (_, i) => known(`Bug ${i}`, {
    output: `line ${i} failed\n`.repeat(250), test: { file: `test/${i}.test.js`, code: `check(${i});\n`.repeat(200) },
  }));
  const text = writeComment(shown({ findings: many }));
  assert.ok(text.length <= 65_000);
  assert.deepEqual(recall(text).map((one) => one.title), many.map((one) => one.title));
  assert.deepEqual(recall(text).map((one) => one.test), many.map((one) => one.test));
});

test('even a huge one stays whole', () => {
  const random = (n: number) => Array.from({ length: n }, () => Math.random().toString(36).slice(2)).join(' ');
  const text = writeComment(shown({ findings: Array.from({ length: 12 }, (_, i) => known(`Bug ${i}`, { why: random(200), test: { file: `test/${i}.test.js`, code: random(900) } })) }));
  assert.ok(text.length <= 65_000);
  assert.ok(recall(text).length > 0);
});
