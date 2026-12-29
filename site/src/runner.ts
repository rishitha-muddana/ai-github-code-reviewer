// A tiny stand-in for Node's test runner. Each file becomes a real module, so the code that runs
// here is the project's own code, unchanged except for where its imports point.
type Test = { name: string; run: () => unknown };
type Result = { ok: boolean; name: string; message: string };

const tests: Test[] = [];
const show = (value: unknown): string => {
  if (typeof value === 'string') return `'${value.replaceAll('\n', '\\n')}'`;
  if (value instanceof RegExp || value instanceof Error) return String(value);
  if (value instanceof Map) return `Map ${show([...value])}`;
  return JSON.stringify(value) ?? String(value);
};
class Failed extends Error {}
const fail = (message: string | undefined, fallback: string): never => { throw new Failed(message ? `${message}\n${fallback}` : fallback); };

function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof Map && b instanceof Map) return same([...a], [...b]);
  if (a instanceof Set && b instanceof Set) return same([...a], [...b]);
  const keys = Reflect.ownKeys(a);
  return keys.length === Reflect.ownKeys(b).length && keys.every((key) => Object.hasOwn(b, key) && same(Reflect.get(a, key), Reflect.get(b, key)));
}
const matches = (error: unknown, wanted: unknown) => {
  if (wanted instanceof RegExp) return wanted.test(String((error as Error)?.message ?? error)) || wanted.test(String(error));
  if (typeof wanted === 'function') return error instanceof (wanted as new () => Error);
  if (wanted && typeof wanted === 'object') return Object.entries(wanted).every(([key, value]) => same(Reflect.get(error as object, key), value));
  return true;
};

const ok = (value: unknown, message?: string) => { if (!value) throw new Failed(message ?? `Expected something true, got ${show(value)}`); };
const equal = (got: unknown, wanted: unknown, message?: string) => { if (!Object.is(got, wanted)) fail(message, `Expected ${show(wanted)}\nGot ${show(got)}`); };
const deepEqual = (got: unknown, wanted: unknown, message?: string) => { if (!same(got, wanted)) fail(message, `Expected ${show(wanted)}\nGot ${show(got)}`); };
const assert = Object.assign(ok, {
  ok, equal, deepEqual, strictEqual: equal, deepStrictEqual: deepEqual,
  notEqual: (got: unknown, not: unknown, message?: string) => { if (Object.is(got, not)) throw new Failed(message ?? `Expected anything but ${show(not)}`); },
  notDeepEqual: (got: unknown, not: unknown, message?: string) => { if (same(got, not)) fail(message, `Expected anything but ${show(not)}`); },
  match: (text: string, pattern: RegExp, message?: string) => { if (!pattern.test(text)) fail(message, `Expected text that matches ${pattern}\nGot ${show(text)}`); },
  doesNotMatch: (text: string, pattern: RegExp, message?: string) => { if (pattern.test(text)) fail(message, `Expected text without ${pattern}\nGot ${show(text)}`); },
  throws: (run: () => unknown, wanted?: unknown) => {
    try { run(); } catch (error) { if (matches(error, wanted)) return; throw error; }
    fail(undefined, 'Expected an error, but nothing was thrown');
  },
  rejects: async (work: Promise<unknown> | (() => Promise<unknown>), wanted?: unknown) => {
    try { await (typeof work === 'function' ? work() : work); } catch (error) { if (matches(error, wanted)) return; throw error; }
    fail(undefined, 'Expected an error, but nothing was thrown');
  },
  doesNotThrow: (run: () => unknown) => { run(); },
  fail: (message?: string) => fail(message, 'Failed'),
});

const test = (name: string, run: (() => unknown) | object, last?: () => unknown) => { tests.push({ name, run: (typeof run === 'function' ? run : last) as () => unknown }); };
const describe = (_name: string, run: () => void) => run();
// What the apps' own code asks for when it loads. The tests never touch files or other programs,
// so anything that would do that stops the test instead.
const parts = (path: string) => { const out: string[] = []; for (const part of path.split('/')) { if (part === '..' && out.length && out.at(-1) !== '..') out.pop(); else if (part && part !== '.' && !(part === '..' && path.startsWith('/'))) out.push(part); } return out; };
const clean = (path: string) => (path.startsWith('/') ? '/' : '') + parts(path).join('/');
const basename = (path: string, ending = '') => { const name = parts(path).at(-1) ?? ''; return ending && name !== ending && name.endsWith(ending) ? name.slice(0, -ending.length) : name; };
const extname = (path: string) => /[^.](\.[^.]*)$/.exec(basename(path))?.[1] ?? '';
const dirname = (path: string) => clean(path.split('/').slice(0, -1).join('/')) || (path.startsWith('/') ? '/' : '.');
const path = {
  sep: '/', basename, extname, dirname, isAbsolute: (one: string) => one.startsWith('/'),
  join: (...all: string[]) => clean(all.filter(Boolean).join('/')) || '.', resolve: (...all: string[]) => clean(`/${all.join('/')}`),
  parse: (one: string) => ({ root: one.startsWith('/') ? '/' : '', dir: dirname(one), base: basename(one), ext: extname(one), name: basename(one, extname(one)) }),
  relative: (from: string, to: string) => { const [a, b] = [parts(from), parts(to)]; let same = 0; while (same < a.length && a[same] === b[same]) same++; return [...a.slice(same).map(() => '..'), ...b.slice(same)].join('/'); },
};
const missing = (name: string) => () => { throw new Error(`${name} isn't available in a browser`); };
const anything: unknown = new Proxy(() => {}, { get: () => anything, apply: () => anything });
Object.assign(self, {
  __node: { test, describe, assert, path, missing, anything },
  process: { env: {}, platform: 'linux', pid: 1 }, setImmediate: (run: () => void) => setTimeout(run, 0),
});

const asModule = (code: string) => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
const NODE: Record<string, string> = {
  'node:test': 'const { test, describe } = self.__node; export default test; export { test, test as it, describe };',
  'node:assert/strict': 'const { assert } = self.__node; export default assert; export const { ok, equal, deepEqual, match, throws, rejects, strictEqual, deepStrictEqual, notEqual, doesNotMatch } = assert;',
};
NODE['node:assert'] = NODE['node:assert/strict'];
NODE['node:os'] = "export const homedir = () => '/home/you', tmpdir = () => '/tmp';";
NODE['node:path'] = 'export const { sep, basename, extname, dirname, isAbsolute, join, resolve, parse, relative } = self.__node.path;';
for (const [name, list] of Object.entries({
  'node:crypto': ['createHash'], 'node:child_process': ['execFile', 'spawn'], 'node:fs': ['existsSync', 'realpathSync'],
  'node:fs/promises': ['lstat', 'mkdir', 'open', 'readFile', 'readdir', 'rename', 'unlink'],
})) NODE[name] = list.map((one) => `export const ${one} = self.__node.missing('${one}');`).join('');
NODE.zod = 'export const z = self.__node.anything;'; // checks what comes in over the web, which no test does

self.onmessage = async ({ data }: MessageEvent<{ code: Record<string, string>; start: string }>) => {
  const made = new Map<string, string>();
  const make = (file: string): string => {
    if (made.has(file)) return made.get(file)!;
    if (NODE[file]) { made.set(file, asModule(NODE[file])); return made.get(file)!; }
    if (!(file in data.code)) throw new Error(`Can't find ${file}`);
    const folder = file.split('/').slice(0, -1);
    const code = data.code[file].replace(/(\bfrom\s*|\bimport\s*)(['"])([^'"\n]+)\2/g, (all, start: string, mark: string, to: string) => {
      if (!to.startsWith('.')) return Object.hasOwn(NODE, to) ? `${start}${mark}${make(to)}${mark}` : all;
      const path = [...folder];
      for (const part of to.split('/')) { if (part === '..') path.pop(); else if (part !== '.') path.push(part); }
      return `${start}${mark}${make(path.join('/'))}${mark}`;
    });
    made.set(file, asModule(code));
    return made.get(file)!;
  };
  const results: Result[] = [];
  const say = (error: unknown) => (error instanceof Failed ? error.message : `${(error as Error)?.name ?? 'Error'}: ${(error as Error)?.message ?? error}`);
  try {
    await import(/* @vite-ignore */ make(data.start));
    for (const one of tests) {
      try { await one.run(); results.push({ ok: true, name: one.name, message: '' }); } catch (error) { results.push({ ok: false, name: one.name, message: say(error) }); }
    }
  } catch (error) {
    results.push({ ok: false, name: data.start, message: say(error) });
  }
  self.postMessage(results);
};
