import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, relative } from 'node:path';
import { inside } from './paths.ts';

const SKIP = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.venv', 'vendor']);
const BIG = 1_000_000;

export function allFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = join(folder, entry.name);
      if (entry.isDirectory() && !SKIP.has(entry.name)) walk(path);
      else if (entry.isFile()) found.push(relative(root, path));
    }
  };
  walk(root);
  return found;
}

// What the AI can do while it thinks: look around, and nothing else
export class Look {
  root: string;
  opened = new Set<string>();

  constructor(root: string) {
    this.root = root;
  }

  list(): string {
    const files = allFiles(this.root);
    const more = files.length > 1500 ? `\n(${files.length - 1500} more files)` : '';
    return files.slice(0, 1500).join('\n') + more;
  }

  read(file: string, from = 1): string {
    const full = inside(this.root, file);
    try {
      if (!full || statSync(full).size > BIG) return `Can't open ${file}`;
      const lines = readFileSync(full, 'utf8').split('\n');
      const start = Math.max(1, Math.floor(from) || 1);
      const part = lines.slice(start - 1, start + 399);
      this.opened.add(normalize(file));
      const more = start + 399 < lines.length ? `\n(${lines.length} lines in all. Ask again with from: ${start + 400})` : '';
      return part.map((line, i) => `${start + i}  ${line}`).join('\n') + more;
    } catch {
      return `Can't open ${file}`;
    }
  }

  search(text: string): string {
    if (!text) return 'Search for what?';
    const hits: string[] = [];
    for (const file of allFiles(this.root)) {
      const full = join(this.root, file);
      if (statSync(full).size > BIG) continue;
      const lines = readFileSync(full, 'utf8').split('\n');
      for (const [i, line] of lines.entries()) {
        if (line.includes(text)) hits.push(`${file}:${i + 1}  ${line.trim().slice(0, 200)}`);
        if (hits.length >= 80) return hits.join('\n') + '\n(only the first 80)';
      }
    }
    return hits.join('\n') || 'Nothing found';
  }

  use(name: string, input: Record<string, unknown>): string {
    if (name === 'list_files') return this.list();
    if (name === 'read_file') return this.read(String(input.file ?? ''), Number(input.from ?? 1));
    if (name === 'search') return this.search(String(input.text ?? ''));
    return `There is no tool called ${name}`;
  }
}

const tool = (name: string, description: string, properties: Record<string, unknown>) => ({
  type: 'function',
  name,
  description,
  parameters: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false },
  strict: true,
});

export const TOOLS = [
  tool('list_files', 'Lists every file in the project.', {}),
  tool('read_file', 'Reads up to 400 lines of a file, with line numbers.', {
    file: { type: 'string', description: 'Path from the top of the project' },
    from: { type: 'integer', description: 'First line to read. Use 1 to start at the top.' },
  }),
  tool('search', 'Finds every line in the project that contains this exact text.', { text: { type: 'string' } }),
];
