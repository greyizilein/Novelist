import { describe, expect, it } from 'vitest';
import { parseBlocks } from '../../src/components/Markdown';

describe('parseBlocks', () => {
  it('splits paragraphs on blank lines and keeps line breaks inside one', () => {
    expect(parseBlocks('One\ntwo\n\nThree', false)).toEqual([
      { type: 'p', text: 'One\ntwo' },
      { type: 'p', text: 'Three' },
    ]);
  });

  it('leaves dialogue dashes alone in prose, so a story is not turned into a list', () => {
    const story = '- Where are you going?\n- Out.';
    expect(parseBlocks(story, false)).toEqual([{ type: 'p', text: story }]);
  });

  it('reads headings, lists and fenced code when rich', () => {
    const blocks = parseBlocks(
      '# Title\n\n- a\n- b\n\n1. one\n2. two\n\n```js\nlet x = 1;\n```',
      true,
    );
    expect(blocks.map((b) => b.type)).toEqual(['h', 'ul', 'ol', 'code']);
    expect(blocks[1]).toEqual({ type: 'ul', items: ['a', 'b'] });
    expect(blocks[3]).toEqual({ type: 'code', text: 'let x = 1;' });
  });

  it('treats an unclosed fence as code to the end, as a reply streams in', () => {
    expect(parseBlocks('Here:\n```\nline one\nline two', true)).toEqual([
      { type: 'p', text: 'Here:' },
      { type: 'code', text: 'line one\nline two' },
    ]);
  });

  it('never produces HTML from the text', () => {
    const b = parseBlocks('<script>alert(1)</script>', true);
    expect(b).toEqual([{ type: 'p', text: '<script>alert(1)</script>' }]);
  });
});
