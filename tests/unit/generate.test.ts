import { describe, expect, it } from 'vitest';
import {
  buildRequest,
  estimateTokens,
  manuscriptText,
  promptMode,
  trimToBudget,
} from '../../src/lib/generate';
import { PRESETS } from '../../src/lib/profiles';

const sampler = PRESETS.balanced;

describe('prompt mode', () => {
  it('uses the saved mode, then falls back by name', () => {
    expect(promptMode({ id: 'x', mode: 'instruct' })).toBe('instruct');
    expect(promptMode({ id: 'humaniser' })).toBe('instruct');
    expect(promptMode({ id: 'storyteller' })).toBe('continue');
    expect(promptMode({ id: 'mine' })).toBe('continue');
  });
});

describe('trimToBudget', () => {
  it('keeps short text as it is', () => {
    expect(trimToBudget('hello world', 100)).toBe('hello world');
  });
  it('keeps the end of long text and starts on a whole word', () => {
    const text = Array.from({ length: 200 }, (_, i) => `word${i}`).join(' ');
    const out = trimToBudget(text, 50);
    expect(out.length).toBeLessThanOrEqual(150);
    expect(text.endsWith(out)).toBe(true);
    expect(out.startsWith('word')).toBe(true);
  });
});

describe('buildRequest', () => {
  const segments = [
    { who: 'me' as const, text: 'Amara reached the well.' },
    { who: 'ai' as const, text: 'She knelt and listened.' },
  ];

  it('continue: instruction, direction and the manuscript go into one prompt', () => {
    const r = buildRequest({
      mode: 'continue',
      format: 'llama3',
      system: 'Write well.',
      segments,
      direction: 'a storm',
      sampler,
      maxContext: 8192,
    });
    expect(r.prompt).toBe(
      '[Write well.\nNext: a storm]\n\nAmara reached the well.\n\nShe knelt and listened.',
    );
    expect(r.stop).toEqual(['<|eot_id|>']);
    expect(r.temperature).toBe(sampler.temperature);
    expect(r.maxLength).toBe(sampler.maxLength);
  });

  it('instruct: wraps the pasted text in the model format', () => {
    const r = buildRequest({
      mode: 'instruct',
      format: 'chatml',
      system: 'Rewrite.',
      segments: [],
      direction: 'Moreover, it is good.',
      sampler,
      maxContext: 8192,
    });
    expect(r.prompt).toBe(
      '<|im_start|>system\nRewrite.<|im_end|>\n<|im_start|>user\nMoreover, it is good.<|im_end|>\n<|im_start|>assistant\n',
    );
    expect(r.stop).toEqual(['<|im_end|>']);
  });

  it('never builds a prompt longer than the model window allows', () => {
    const long = [{ who: 'me' as const, text: 'word '.repeat(20000) }];
    const r = buildRequest({
      mode: 'continue',
      format: 'gemma',
      system: 'S',
      segments: long,
      direction: '',
      sampler,
      maxContext: 4096,
    });
    expect(estimateTokens(r.prompt) + sampler.maxLength).toBeLessThanOrEqual(4096);
  });

  it('joins manuscript paragraphs and skips empty ones', () => {
    expect(
      manuscriptText([
        { who: 'me', text: ' a ' },
        { who: 'ai', text: '' },
        { who: 'ai', text: 'b' },
      ]),
    ).toBe('a\n\nb');
  });
});
