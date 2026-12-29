/*
  Runs the January version, unchanged, on every pull request in the exam.
  GitHub is pretend. It behaves like the real one: 30 files a page, and patches without headers.

  Without a key: saves what January's version would ask the AI, in exam/work/january/
  With OPENAI_API_KEY: asks the model it was written for and saves its reviews in results/january-original/

  node exam/january.cjs real  does the same for the real changes. Run node exam/real.ts first.
*/
const Module = require('node:module');
const { execFileSync } = require('node:child_process');
const { generateKeyPairSync } = require('node:crypto');
const { mkdirSync, readFileSync, writeFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const live = Boolean(process.env.OPENAI_API_KEY);
const real = process.argv[2] === 'real';
const changes = join(__dirname, real ? 'work/real-changes' : 'changes');
const out = live ? join(__dirname, `../results/january-original${real ? '-real' : ''}`) : join(__dirname, `work/january${real ? '-real' : ''}`);
mkdirSync(out, { recursive: true });
const ids = readdirSync(changes).filter((file) => file.endsWith('.patch')).map((file) => file.slice(0, -6)).sort();

function filesOf(id) {
  return readFileSync(join(changes, `${id}.patch`), 'utf8').split(/^diff --git /m).slice(1).map((part) => ({
    filename: part.match(/ b\/(.+)/)[1],
    patch: /^@@/m.test(part) ? part.slice(part.search(/^@@/m)).replace(/\n$/, '') : undefined,
  }));
}

let id;
let posted;
const axios = {
  get: async (url) => ({ data: url.includes('/files') ? filesOf(id).slice(0, 30) : [] }),
  post: async (url, body) => { if (body.body) posted = body.body; return { data: { token: 'pretend' } }; },
};
class PretendAI {
  chat = { completions: { create: async ({ messages }) => {
    writeFileSync(join(out, `${id}.txt`), messages.map((one) => `[${one.role}]\n${one.content.trim()}`).join('\n\n'));
    return { choices: [{ message: { content: '' } }] };
  } } };
}
const load = Module._load;
Module._load = (name, ...rest) => (name === 'axios' ? axios : name === 'openai' && !live ? PretendAI : load(name, ...rest));

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const keyFile = join(__dirname, 'work/pretend.pem');
mkdirSync(join(__dirname, 'work'), { recursive: true });
writeFileSync(keyFile, privateKey);
Object.assign(process.env, { PORT: '4871', GITHUB_APP_ID: '1', GITHUB_INSTALLATION_ID: '1', GITHUB_PRIVATE_KEY_PATH: keyFile });
const say = console.log;
console.log = () => {};
if (!live) process.env.OPENAI_API_KEY = 'pretend';
require('../january/index.js');

setTimeout(async () => {
  for (id of ids) {
    await fetch('http://127.0.0.1:4871/webhook/github', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-github-event': 'issue_comment' },
      body: JSON.stringify({ action: 'created', comment: { body: '/review' }, issue: { number: Number(id.match(/\d+/)[0]) }, repository: { name: JSON.parse(readFileSync(join(changes, `${id}.json`), 'utf8')).project, owner: { login: 'example' } } }),
    });
    if (live) writeFileSync(join(out, `${id}.md`), posted.split('\n').slice(3, -2).join('\n').trim() + '\n');
  }
  say(`${ids.length} saved in ${out}`);
  process.exit();
}, 500);
