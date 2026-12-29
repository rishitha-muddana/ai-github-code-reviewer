import Runner from './runner.ts?worker';

export type Result = { ok: boolean; name: string; message: string };

// Runs one test file against a project, for real, in a worker. Stops it after 5 seconds.
export function runTest(code: Record<string, string>, test: { file: string; code: string }): Promise<Result[]> {
  return new Promise((resolve) => {
    const worker = new Runner();
    const end = (results: Result[]) => { clearTimeout(timer); worker.terminate(); resolve(results); };
    const timer = setTimeout(() => end([{ ok: false, name: test.file, message: 'Stopped after 5 seconds' }]), 5000);
    worker.onmessage = (event: MessageEvent<Result[]>) => end(event.data);
    worker.onerror = (event) => end([{ ok: false, name: test.file, message: event.message || 'It crashed' }]);
    worker.postMessage({ code: { ...code, [test.file]: test.code }, start: test.file });
  });
}

// The files that a fix changes
export function applyFix(code: Record<string, string>, fix: { file: string; find: string; replace: string }[]): Record<string, string> {
  const fixed: Record<string, string> = {};
  for (const { file, find, replace } of fix) fixed[file] = (fixed[file] ?? code[file]).replace(find, () => replace);
  return fixed;
}
