import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build, ids, key, keyTest } from '../exam/build.ts';
import { passes, prove, run, tidy, type Commands } from '../src/prove.ts';
import type { Edit, Finding } from '../src/types.ts';

const commands: Commands = { testOne: 'node --test {file}', testAll: 'npm test', seconds: 30 };
const place = () => mkdtempSync(join(tmpdir(), 'exam-'));
const finding = (code: string, fix: Edit[], file = 'test/new.test.js'): Finding => ({
  title: 'A bug', file: 'src/a.js', line: 1, why: 'Because', test: { file, code }, fix,
});
const js = (body: string) => `import test from 'node:test';\nimport assert from 'node:assert/strict';\n${body}`;

test('every bug in the exam can be proven', async () => {
  for (const id of ids.filter((one) => key(one).bug)) {
    const proof = await prove(build(id, place()), finding(keyTest(id), key(id).fix!), commands);
    assert.equal(proof.reason, 'proven', `${id}: ${proof.reason}`);
  }
});

test('keeps what a test says about the bug and drops the rest', () => {
  const printed = [
    '✖ the gate opens (229.1ms)', 'ℹ tests 1', 'ℹ duration_ms 272.9', '',
    "  'S1-B2' !== 'S1-C4'",
    '      at TestContext.<anonymous> (file:///tmp/review-hOEugr/test/seat.test.js:21:10)',
    '      at Test.run (node:internal/test_runner/test:1432:25)',
  ].join('\n');
  assert.equal(tidy(printed), "✖ the gate opens\n\n  'S1-B2' !== 'S1-C4'\n      at TestContext.<anonymous> (test/seat.test.js:21:10)");
});

test('a test that passes proves nothing', async () => {
  const root = build('pr-06', place());
  const proof = await prove(root, finding(js("test('fine', () => assert.ok(true));"), key('pr-06').fix!), commands);
  assert.equal(proof.reason, 'no-failure');
});

test('a bug without a test is reported as not checked', async () => {
  const proof = await prove(place(), { ...finding('', []), test: null }, commands);
  assert.equal(proof.reason, 'no-test');
});

test('a test with a mistake in it proves nothing', async () => {
  const root = build('pr-06', place());
  const proof = await prove(root, finding(js("import { nothing } from '../src/nowhere.js';"), key('pr-06').fix!), commands);
  assert.equal(proof.reason, 'still-fails');
});

test('undoing something the author meant to do is not a fix', async () => {
  // pr-13 charges one booking fee per order on purpose, and has a test for it
  const root = build('pr-13', place());
  const code = js(`import { orderTotal } from '../src/prices.js';
    test('charges a fee for every ticket', () => assert.equal(orderTotal({ starts: '19:30' }, ['adult', 'child']), 2600));`);
  const fix = [{
    file: 'src/prices.js',
    find: 'return types.reduce((sum, type) => sum + ticketPrice(show, type), BOOKING_FEE);',
    replace: 'return types.reduce((sum, type) => sum + ticketPrice(show, type) + BOOKING_FEE, 0);',
  }];
  assert.equal((await prove(root, finding(code, fix), commands)).reason, 'breaks-tests');
});

test('a fix has to match the code', async () => {
  const root = build('pr-06', place());
  const wrong = [{ file: 'src/pages.js', find: 'not in the file', replace: '' }];
  assert.equal((await prove(root, finding(keyTest('pr-06'), wrong), commands)).reason, 'bad-fix');
});

test("a fix can't touch tests or the way tests run", async () => {
  const root = build('pr-06', place());
  for (const file of ['test/notes.test.js', 'package.json', '../outside.js', '.github/workflows/x.yml']) {
    const fix = [{ file, find: 'a', replace: 'b' }];
    assert.equal((await prove(root, finding(keyTest('pr-06'), fix), commands)).reason, 'bad-fix', file);
  }
});

test("a test can't replace a file or leave the project", async () => {
  const root = build('pr-06', place());
  for (const file of ['test/notes.test.js', '../new.test.js', '/tmp/new.test.js', 'src/pages2.js', '.git/hooks/x.test.js']) {
    assert.equal((await prove(root, finding(keyTest('pr-06'), key('pr-06').fix!, file), commands)).reason, 'bad-test', file);
  }
});

test('a test that changes its mind proves nothing', async () => {
  const root = build('pr-06', place());
  const flag = join(place(), 'flag');
  const code = js(`import { existsSync, writeFileSync } from 'node:fs';
    test('random', () => { const seen = existsSync('${flag}'); writeFileSync('${flag}', ''); assert.ok(seen); });`);
  assert.equal((await prove(root, finding(code, key('pr-06').fix!), commands)).reason, 'random');
});

test('two tests for the same bug are noticed', async () => {
  const root = build('pr-06', place());
  const old = finding(js(`import { page } from '../src/pages.js';
    test('page 2', () => assert.deepEqual(page([1, 2, 3, 4], 1, 2), [3, 4]));`), key('pr-06').fix!);
  const other = finding(js("test('something else', () => assert.ok(false));"), key('pr-06').fix!);
  const proof = await prove(root, finding(keyTest('pr-06'), key('pr-06').fix!), commands, [other, old]);
  assert.equal(proof.repeats, 1);
});

test('an old test passes once the bug is fixed', async () => {
  const root = build('pr-06', place());
  const old = finding(keyTest('pr-06'), key('pr-06').fix!);
  assert.equal((await passes(root, old, commands)).ok, false);
  const fix = key('pr-06').fix![0];
  writeFileSync(join(root, fix.file), `export function page(notes, number, size = 20) {\n  return ${fix.replace};\n}\n`);
  assert.equal((await passes(root, old, commands)).ok, true);
});

test('an old test still works after the author adds it to the project', async () => {
  const root = build('pr-06', place());
  const fix = key('pr-06').fix!;
  writeFileSync(join(root, 'test/new.test.js'), keyTest('pr-06'));
  writeFileSync(join(root, fix[0].file), `export function page(notes, number, size = 20) {\n  return ${fix[0].replace};\n}\n`);
  assert.equal((await passes(root, finding(keyTest('pr-06'), fix), commands)).ok, true);
});

test('code from a pull request finds no secrets', async () => {
  process.env.OPENAI_API_KEY = 'secret-key';
  const { output } = await run('env', place(), 10);
  delete process.env.OPENAI_API_KEY;
  assert.doesNotMatch(output, /secret-key|OPENAI/);
});

test('a test that never ends is stopped', async () => {
  const { ok, output } = await run('sleep 60 & sleep 60', place(), 1);
  assert.equal(ok, false);
  assert.match(output, /Stopped after 1 seconds/);
});
