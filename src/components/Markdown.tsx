import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; level: number; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'code'; text: string };

/** Splits text into paragraphs, and when `rich` also headings, lists and fenced code. Nothing is ever treated as HTML. */
export function parseBlocks(src: string, rich: boolean): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  const endPara = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join('\n') });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^```/.test(line)) {
      endPara();
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i]!)) code.push(lines[i++]!);
      blocks.push({ type: 'code', text: code.join('\n') }); // an unclosed fence runs to the end, as it streams in
      continue;
    }
    if (rich) {
      const h = /^(#{1,3})\s+(.*)$/.exec(line);
      if (h) {
        endPara();
        blocks.push({ type: 'h', level: h[1]!.length, text: h[2]! });
        continue;
      }
      const ul = /^\s*[-*]\s+(.*)$/.exec(line);
      const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      if (ul || ol) {
        endPara();
        const kind = ul ? 'ul' : 'ol';
        const re = ul ? /^\s*[-*]\s+(.*)$/ : /^\s*\d+[.)]\s+(.*)$/;
        const items = [(ul ?? ol)![1]!];
        while (i + 1 < lines.length && re.test(lines[i + 1]!))
          items.push(re.exec(lines[++i]!)![1]!);
        blocks.push({ type: kind, items });
        continue;
      }
    }
    if (line.trim() === '') endPara();
    else para.push(line);
  }
  endPara();
  return blocks;
}

const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^\s*][^*\n]*\*|_[^\s_][^_\n]*_)/g;

/** Bold, italic and inline code. Anything else is plain text. */
export function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
      return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^[*_][^\s*_].*[*_]$/.test(part) && part.length > 2)
      return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function CodeBlock({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="codeblock">
      <button
        className="btn sm"
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? 'Copied' : 'Copy code'}
      </button>
      <pre>
        <code>{text}</code>
      </pre>
    </div>
  );
}

/** A reply as readable text. Memoised so only the reply that is still arriving is redrawn. */
export const Markdown = memo(function Markdown({ text, rich }: { text: string; rich: boolean }) {
  const blocks = useMemo(() => parseBlocks(text, rich), [text, rich]);
  return (
    <div className="md">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'p':
            return <p key={i}>{inline(b.text)}</p>;
          case 'h':
            return b.level === 1 ? (
              <h2 key={i}>{inline(b.text)}</h2>
            ) : (
              <h3 key={i}>{inline(b.text)}</h3>
            );
          case 'ul':
            return (
              <ul key={i}>
                {b.items.map((t, j) => (
                  <li key={j}>{inline(t)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i}>
                {b.items.map((t, j) => (
                  <li key={j}>{inline(t)}</li>
                ))}
              </ol>
            );
          case 'code':
            return <CodeBlock key={i} text={b.text} />;
        }
      })}
    </div>
  );
});
