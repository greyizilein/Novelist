// Runs the same client against a real KoboldCpp, only when REAL_KOBOLD_URL is set.
// Example: REAL_KOBOLD_URL=http://localhost:5001 npm test
import { describe, expect, it } from 'vitest';
import { connect, getPerf, streamGenerate } from '../../src/lib/kobold';
import { buildInstructPrompt } from '../../src/lib/formats';

const url = process.env.REAL_KOBOLD_URL;

describe.skipIf(!url)('against a real KoboldCpp', () => {
  it('connects, streams and reports speed', async () => {
    const info = await connect(url!);
    expect(info.version).toMatch(/^\d/);
    const tokens: string[] = [];
    for await (const c of streamGenerate(url!, {
      prompt: buildInstructPrompt('chatml', 'Reply in one short sentence.', [
        { role: 'user', text: 'Say hello.' },
      ]),
      maxLength: 16,
      maxContext: info.maxContext,
      temperature: 0.8,
      minP: 0.05,
      dryMultiplier: 0.8,
      repPen: 1.05,
      stop: ['<|im_end|>'],
    })) {
      if (c.token) tokens.push(c.token);
    }
    expect(tokens.length).toBeGreaterThan(1);
    expect((await getPerf(url!)).evalSpeed).toBeGreaterThan(0);
  });
});
