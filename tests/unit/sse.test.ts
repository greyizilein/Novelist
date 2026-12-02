import { describe, expect, it } from 'vitest';
import { readSse } from '../../src/lib/sse';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(c) {
      chunks.forEach((x) => c.enqueue(enc.encode(x)));
      c.close();
    },
  });
}
async function collect<T>(g: AsyncGenerator<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const x of g) out.push(x);
  return out;
}

describe('readSse', () => {
  it('parses KoboldCpp native messages', async () => {
    const body = streamOf([
      'event: message\ndata: {"token": "Hi", "finish_reason": null}\n\n',
      'event: message\ndata: {"token": "", "finish_reason": "length"}\n\n',
    ]);
    expect(await collect(readSse(body))).toEqual([
      { token: 'Hi', finish_reason: null },
      { token: '', finish_reason: 'length' },
    ]);
  });

  it('handles messages split across network chunks', async () => {
    const body = streamOf([
      'event: message\nda',
      'ta: {"token": "a',
      'b"}\n\nevent: message\ndata: {"token":"c"}\n\n',
    ]);
    expect((await collect<{ token: string }>(readSse(body))).map((x) => x.token)).toEqual([
      'ab',
      'c',
    ]);
  });

  it('handles Windows line endings and the [DONE] marker', async () => {
    const body = streamOf(['data: {"token":"x"}\r\n\r\ndata: [DONE]\r\n\r\n']);
    expect(await collect(readSse(body))).toEqual([{ token: 'x' }]);
  });

  it('skips broken messages instead of failing', async () => {
    const body = streamOf(['data: {oops\n\ndata: {"token":"ok"}\n\n']);
    expect(await collect(readSse(body))).toEqual([{ token: 'ok' }]);
  });
});
