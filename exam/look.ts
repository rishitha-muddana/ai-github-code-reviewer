// The three tools for an AI that works from a command line. Keeps a list of what it used.
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [job = '', name = '', what = '', from = '1'] = process.argv.slice(2);
const here = import.meta.dirname;
const place = join(here, job);
const { Look } = await import(existsSync(join(here, 'tools')) ? './tools/look.ts' : '../src/look.ts') as typeof import('../src/look.ts');
const look = new Look(join(place, 'code'));
const tools: Record<string, () => string> = {
  list: () => look.list(),
  read: () => look.read(what, Number(from)),
  search: () => look.search(what),
};
if (!/^job-\d$/.test(job) || !tools[name]) {
  console.log('Usage: node look.ts job-1 list | read <file> [from] | search <text>');
} else {
  appendFileSync(join(place, 'looked.txt'), `${name} ${what}\n`);
  console.log(tools[name]());
}
