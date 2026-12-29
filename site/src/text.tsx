import { Fragment, type ReactNode } from 'react';

// Draws `code` and **bold** inside a sentence
export function Words({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**')) return <strong key={i}><Words text={part.slice(2, -2)} /></strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

// Moves code to the left edge
export function moveLeft(text: string): string {
  const lines = text.replace(/\n$/, '').split('\n');
  const spare = Math.min(...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length));
  return lines.map((line) => line.slice(spare)).join('\n');
}

export function Code({ text, diff = false }: { text: string; diff?: boolean }) {
  const lines = (diff ? text.replace(/\n$/, '') : moveLeft(text)).split('\n');
  const kind = (line: string) => (!diff ? undefined : line.startsWith('+') ? 'added' : line.startsWith('-') ? 'removed' : line.startsWith('@@') || line.startsWith('▸') ? 'place' : undefined);
  return (
    <pre tabIndex={0}><code>{lines.map((line, i) => <span key={i} className={kind(line)}>{line || ' '}{'\n'}</span>)}</code></pre>
  );
}

// A change without the parts only Git needs. Very long files are shortened.
export function patchText(patch: string): string {
  return patch.split(/^diff --git /m).slice(1).map((part) => {
    const name = part.match(/ b\/(.+)/)?.[1] ?? '';
    const body = part.slice(Math.max(0, part.search(/^@@/m))).replace(/\n$/, '').split('\n');
    const cut = body.length > 60 ? [...body.slice(0, 24), `▸ ${body.length - 24} more lines`] : body;
    return [`▸ ${name}`, ...cut].join('\n');
  }).join('\n');
}

// January's reviews are Markdown. This covers the parts they use.
export function Review({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: ReactNode[] = [];
  const close = () => { if (list.length) out.push(<ul key={out.length}>{list}</ul>); list = []; };
  const blocks = text.split(/(^ *```[\s\S]*?^ *```$)/m);
  for (const block of blocks) {
    if (/^ *```/.test(block)) { close(); out.push(<Code key={out.length} text={block.split('\n').slice(1, -1).join('\n')} />); continue; }
    for (const line of block.split('\n')) {
      if (!line.trim()) continue;
      if (/^#+ /.test(line)) { close(); out.push(<h5 key={out.length}>{line.replace(/^#+ /, '')}</h5>); }
      else if (/^- /.test(line)) list.push(<li key={list.length}><Words text={line.slice(2)} /></li>);
      else { close(); out.push(<p key={out.length}><Words text={line.trim()} /></p>); }
    }
  }
  close();
  return <div className="review">{out}</div>;
}
