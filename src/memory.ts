import { gunzipSync, gzipSync } from 'node:zlib';
import { isFinding } from './answer.ts';
import { REASONS, type Remembered } from './types.ts';

export const MARK = '<!-- ai-code-review -->';
const PATTERN = /<!-- memory:([A-Za-z0-9+/=]+) -->/;

// The comment carries its own findings, tests included, so there's no database to run
export function remember(findings: Remembered[]): string {
  return `<!-- memory:${gzipSync(JSON.stringify(findings)).toString('base64')} -->`;
}

export function recall(comment: string): Remembered[] {
  const found = comment.match(PATTERN);
  if (!found) return [];
  try {
    const data = JSON.parse(gunzipSync(Buffer.from(found[1], 'base64'), { maxOutputLength: 5_000_000 }).toString()) as unknown;
    return Array.isArray(data) ? data.filter((one) => isFinding(one) && (one as Remembered).reason in REASONS) as Remembered[] : [];
  } catch {
    return [];
  }
}
