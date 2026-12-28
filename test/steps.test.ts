// Runs the four steps the way GitHub Actions does, against a pretend GitHub and a pretend AI
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, before, beforeEach } from 'node:test';
import { promisify } from 'node:util';
import { execFileSync } from 'node:child_process';
import { build, key, keyTest } from '../exam/build.ts';

const MAIN = join(import.meta.dirname, '../src/main.ts');
const exec = promisify(execFile);
const body = async (request: IncomingMessage) => { let text = ''; for await (const part of request) text += part; return text ? JSON.parse(text) : {}; };

type Saved = { id: number; body: string; user: { login: string; type: string } };
let comments: Saved[] = [];
let asked: Record<string, unknown>[] = [];
let aiWorks = true;
let head = '';
let url = '';

const findings = () => [{
  title: 'Every page after the first is empty', file: 'src/pages.js', line: 2, why: 'slice() takes an end position.',
  test: { file: 'test/second-page.test.js', code: keyTest('pr-06') }, fix: key('pr-06').fix,
}];

const server = createServer(async (request, response) => {
  const send = (data: unknown, status = 200, headers = {}) => { response.writeHead(status, { 'content-type': 'application/json', ...headers }); response.end(JSON.stringify(data)); };
  const path = request.url!;
  if (path === '/responses') {
    const data = await body(request);
    asked.push(data);
    if (!aiWorks) return send({ error: 'no' }, 400);
    if (data.input.length === 1) return send({ output: [{ type: 'reasoning', id: 'r1' }, { type: 'function_call', call_id: 'c1', name: 'read_file', arguments: '{"file":"README.md","from":1}' }] });
    return send({ output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ findings: findings() }) }] }] });
  }
  if (path.endsWith('/pulls/7')) return send({ title: 'Page size', body: 'A size', base: { sha: 'main' }, head: { sha: head }, changed_files: 2 });
  if (path.includes('/issues/7/comments') && request.method === 'GET') {
    const page = Number(new URL(path, url).searchParams.get('page') ?? 1);
    const more = comments.length > page * 100;
    return send(comments.slice((page - 1) * 100, page * 100), 200, more ? { link: `<${url}/repos/o/r/issues/7/comments?per_page=100&page=${page + 1}>; rel="next"` } : {});
  }
  if (path.includes('/issues/7/comments')) { comments.push({ id: comments.length + 1, body: (await body(request)).body, user: { login: 'github-actions[bot]', type: 'Bot' } }); return send({}, 201); }
  if (path.includes('/issues/comments/') && request.method === 'PATCH') { comments.find((one) => one.id === Number(path.split('/').pop()))!.body = (await body(request)).body; return send({}); }
  send({}, 404);
});

before(async () => { await new Promise<void>((done) => server.listen(0, '127.0.0.1', done)); url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; });
after(() => server.close());
beforeEach(() => { comments = []; asked = []; aiWorks = true; });

const human = (id: number): Saved => ({ id, body: 'Looks good', user: { login: 'ana', type: 'User' } });

async function review(root: string, mode: 'full' | 'older' = 'full', env: Record<string, string> = { OPENAI_API_KEY: 'k' }) {
  const out = mkdtempSync(join(tmpdir(), 'steps-'));
  const step = (name: string, extra: string[] = [], more = {}) => exec('node', [MAIN, name, '--repo', 'o/r', '--pull', '7', '--code', root, ...extra],
    { cwd: out, env: { PATH: process.env.PATH, GITHUB_API_URL: url, AI_URL: url, ...more } });
  await step('start', [], { GITHUB_TOKEN: 't' });
  let failed = false;
  if (mode === 'full') await step('think', [], env).catch(() => { failed = true; });
  await step('prove');
  await step('post', [...(mode === 'older' ? ['--only', 'older'] : []), ...(failed ? ['--failed', 'true'] : [])], { GITHUB_TOKEN: 't' });
  return out;
}

function change(root: string) {
  head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
}

function pushFix(root: string) {
  const fix = key('pr-06').fix![0];
  const file = join(root, fix.file);
  execFileSync('node', ['-e', `const fs=require('fs');fs.writeFileSync(${JSON.stringify(file)},fs.readFileSync(${JSON.stringify(file)},'utf8').replace(${JSON.stringify(fix.find)},${JSON.stringify(fix.replace)}))`]);
  execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x', '-c', 'commit.gpgsign=false', 'commit', '-qam', 'Fix the pages'], { cwd: root });
  change(root);
}

test('finds a bug, proves it, and marks it fixed after a push without asking the AI again', async () => {
  const root = build('pr-06', mkdtempSync(join(tmpdir(), 'code-')));
  change(root);
  await review(root);
  assert.equal(comments.length, 1);
  assert.match(comments[0].body, /1 bug, each with a test that fails/);
  assert.equal(asked.length, 2);
  assert.match(JSON.stringify(asked[1].input), /function_call_output.*A shared notebook/s);

  pushFix(root);
  await review(root, 'older', {});
  assert.equal(asked.length, 2);
  assert.equal(comments.length, 1);
  assert.match(comments[0].body, /The bug is fixed/);
});

test('updates its own comment on a busy pull request', async () => {
  // January's version only looked at the first 30 comments, then posted a new one every time
  comments = Array.from({ length: 140 }, (_, i) => human(i + 1));
  const root = build('pr-06', mkdtempSync(join(tmpdir(), 'code-')));
  change(root);
  await review(root);
  await review(root);
  assert.equal(comments.filter((one) => one.user.type === 'Bot').length, 1);
});

test("someone else's comment is never taken for its own", async () => {
  const root = build('pr-06', mkdtempSync(join(tmpdir(), 'code-')));
  change(root);
  await review(root);
  const copy = comments[0].body;
  comments = [{ ...human(1), body: copy }];
  await review(root);
  assert.equal(comments.length, 2);
  assert.equal(comments[0].body, copy);
});

test('keeps the last review when the AI fails', async () => {
  const root = build('pr-06', mkdtempSync(join(tmpdir(), 'code-')));
  change(root);
  await review(root);
  aiWorks = false;
  await review(root);
  assert.match(comments[0].body, /Every page after the first is empty/);
  assert.match(comments[0].body, /couldn't be reached/);
});

test('says so when there is no key, and stays quiet on a push with nothing to update', async () => {
  const root = build('pr-06', mkdtempSync(join(tmpdir(), 'code-')));
  change(root);
  await review(root, 'older', {});
  assert.equal(comments.length, 0);
  await review(root, 'full', {});
  assert.match(comments[0].body, /No AI key is set up/);
});

test('results that were tampered with are refused', async () => {
  const root = build('pr-06', mkdtempSync(join(tmpdir(), 'code-')));
  change(root);
  const out = await review(root);
  const proofs = JSON.parse(readFileSync(join(out, 'proofs.json'), 'utf8'));
  proofs.proofs.push({ reason: 'proven', output: 'made up' });
  execFileSync('node', ['-e', `require('fs').writeFileSync(${JSON.stringify(join(out, 'proofs.json'))},${JSON.stringify(JSON.stringify(proofs))})`]);
  await assert.rejects(exec('node', [MAIN, 'post', '--repo', 'o/r', '--pull', '7'], { cwd: out, env: { PATH: process.env.PATH, GITHUB_API_URL: url, GITHUB_TOKEN: 't' } }), /don't match/);
});
