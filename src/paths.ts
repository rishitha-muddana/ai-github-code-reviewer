import { lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, normalize, sep } from 'node:path';

// Pull requests come from strangers and file names come from an AI, so nothing may point
// outside the project. That includes links: a link to /proc/self/environ would show the API key.
export function inside(root: string, file: string): string | null {
  if (!file || file.includes('\0') || isAbsolute(file)) return null;
  const clean = normalize(file);
  const parts = clean.split(sep);
  if (parts.includes('..') || parts.includes('.git') || parts.includes('node_modules')) return null;
  const full = `${realpathSync(root)}${sep}${clean}`;
  for (let path = full; path.length > realpathSync(root).length; path = dirname(path)) {
    try {
      if (lstatSync(path).isSymbolicLink()) return null;
    } catch {
      // It doesn't exist yet
    }
  }
  return full;
}

export function isTest(file: string): boolean {
  return /(^|\/)(tests?|__tests__|spec)\//.test(file) || /[._-](test|spec)\.\w+$/.test(file) || /(^|\/)test_[^/]+$/.test(file);
}

// Files that decide how tests run. Changing one could make any test pass.
export function isSetup(file: string): boolean {
  return file.startsWith('.github/') || /(^|\/)(package(-lock)?\.json|[^/]*\.config\.\w+|Makefile|pyproject\.toml|conftest\.py)$/.test(file);
}
