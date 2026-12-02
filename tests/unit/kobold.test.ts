import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startMock } from '../../mock-kobold/server.mjs';
import { connect, getPerf, KoboldError, streamGenerate } from '../../src/lib/kobold';

let mock: Awaited<ReturnType<typeof startMock>>;
beforeAll(async () => {
  mock = await startMock({ port: 0, delayMs: 1 });
});
afterAll(async () => {
  await mock.close();
});

const req = {
  prompt: 'Once',
  maxLength: 20,
  maxContext: 8192,
  temperature: 0.9,
  minP: 0.06,
  dryMultiplier: 0.8,
  repPen: 1.05,
  stop: ['<|eot_id|>'],
};

describe('KoboldCpp client', () => {
  it('reads the loaded model, version and context size', async () => {
    const info = await connect(mock.url);
    expect(info.model).toBe('Llama-3-Lumimaid-8B-v0.1.q4_k_m');
    expect(info.version).toBe('1.125.1');
    expect(info.maxContext).toBe(8192);
  });

  it('reads speed', async () => {
    expect((await getPerf(mock.url)).evalSpeed).toBeCloseTo(38.2);
  });

  it('streams tokens and ends with a finish reason', async () => {
    const tokens: string[] = [];
    let finish: string | null = null;
    for await (const c of streamGenerate(mock.url, req)) {
      if (c.token) tokens.push(c.token);
      if (c.finish_reason) finish = c.finish_reason;
    }
    expect(tokens.join('')).toMatch(/^A single line of footprints/);
    expect(finish).toBe('length');
  });

  it('sends the sampler settings under the names KoboldCpp expects', async () => {
    for await (const c of streamGenerate(mock.url, req)) void c;
    const sent = mock.seen.prompts.at(-1) as Record<string, unknown>;
    expect(sent).toMatchObject({
      prompt: 'Once',
      max_length: 20,
      max_context_length: 8192,
      temperature: 0.9,
      min_p: 0.06,
      dry_multiplier: 0.8,
      rep_pen: 1.05,
      stop_sequence: ['<|eot_id|>'],
    });
  });

  it('stops quietly when aborted', async () => {
    const ctrl = new AbortController();
    const got: string[] = [];
    for await (const c of streamGenerate(mock.url, { ...req, maxLength: 200 }, ctrl.signal)) {
      got.push(c.token);
      if (got.length === 2) ctrl.abort();
    }
    expect(got.length).toBeGreaterThanOrEqual(2);
    expect(got.length).toBeLessThan(20);
  });

  it('reports an unreachable session', async () => {
    await expect(connect('http://127.0.0.1:1')).rejects.toMatchObject({ kind: 'unreachable' });
  });

  it('reports an address that is not KoboldCpp', async () => {
    const fake = async (url: string | URL | Request) =>
      new Response(JSON.stringify({ hello: String(url) }), { status: 200 });
    await expect(
      connect('https://x.example.com', { fetch: fake as typeof fetch }),
    ).rejects.toBeInstanceOf(KoboldError);
    await expect(
      connect('https://x.example.com', { fetch: fake as typeof fetch }),
    ).rejects.toMatchObject({ kind: 'not-kobold' });
  });
});
