import { MOST_FINDINGS } from './prompt.ts';
import type { Finding } from './types.ts';

const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= most;

// Turns what the AI wrote into findings. Anything with the wrong shape is dropped.
export function readAnswer(json: string): Finding[] {
  const start = json.indexOf('{');
  const data = JSON.parse(json.slice(start, json.lastIndexOf('}') + 1)) as { findings?: unknown };
  if (!Array.isArray(data.findings)) throw new Error('The answer has no list of findings');
  return data.findings.filter(isFinding).slice(0, MOST_FINDINGS);
}

export function isFinding(value: unknown): value is Finding {
  const one = value as Finding;
  return Boolean(one) && isText(one.title, 300) && isText(one.file, 500) && Number.isInteger(one.line) && isText(one.why, 3000)
    && (one.test === null || (Boolean(one.test) && isText(one.test.file, 500) && isText(one.test.code, 20_000)))
    && Array.isArray(one.fix) && one.fix.length <= 20
    && one.fix.every((edit) => Boolean(edit) && isText(edit.file, 500) && isText(edit.find, 20_000)
      && typeof edit.replace === 'string' && edit.replace.length <= 20_000);
}
