/** Reads a Server-Sent Events stream and yields the parsed JSON of each message. */
export async function* readSse<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let split: number;
      while ((split = nextBoundary(buffer)) !== -1) {
        const block = buffer.slice(0, split);
        buffer = buffer.slice(split).replace(/^(\r?\n){1,2}/, '');
        const parsed = parseBlock<T>(block);
        if (parsed !== undefined) yield parsed;
      }
    }
    const tail = parseBlock<T>(buffer);
    if (tail !== undefined) yield tail;
  } finally {
    reader.releaseLock();
  }
}

function nextBoundary(text: string): number {
  const a = text.indexOf('\n\n');
  const b = text.indexOf('\r\n\r\n');
  if (a === -1) return b;
  if (b === -1) return a;
  return Math.min(a, b);
}

function parseBlock<T>(block: string): T | undefined {
  const data = block
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart())
    .join('\n');
  if (!data || data === '[DONE]') return undefined;
  try {
    return JSON.parse(data) as T;
  } catch {
    return undefined;
  }
}
