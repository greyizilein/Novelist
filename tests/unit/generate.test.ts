import { describe, expect, it } from 'vitest';
import {
  buildChatRequest,
  estimateTokens,
  manuscriptText,
  systemWithVoice,
  trimToBudget,
} from '../../src/lib/generate';
import { PRESETS } from '../../src/lib/profiles';
import type { Segment } from '../../src/lib/db';

const sampler = PRESETS.balanced;
const me = (text: string): Segment => ({ who: 'me', text });
const ai = (text: string): Segment => ({ who: 'ai', text });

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

describe('buildChatRequest', () => {
  it('puts the instruction and the conversation into the model chat format', () => {
    const r = buildChatRequest({
      format: 'llama3',
      system: 'You write stories.',
      messages: [me('A well in the desert.'), ai('Amara knelt.'), me('Go on.')],
      sampler,
      maxContext: 8192,
    });
    expect(r.prompt).toBe(
      '<|start_header_id|>system<|end_header_id|>\n\nYou write stories.<|eot_id|>' +
        '<|start_header_id|>user<|end_header_id|>\n\nA well in the desert.<|eot_id|>' +
        '<|start_header_id|>assistant<|end_header_id|>\n\nAmara knelt.<|eot_id|>' +
        '<|start_header_id|>user<|end_header_id|>\n\nGo on.<|eot_id|>' +
        '<|start_header_id|>assistant<|end_header_id|>\n\n',
    );
    expect(r.stop).toEqual(['<|eot_id|>']);
    expect(r.temperature).toBe(sampler.temperature);
    expect(r.maxLength).toBe(sampler.maxLength);
  });

  it('carries on a reply that was cut off by writing the start of it after the opening', () => {
    const r = buildChatRequest({
      format: 'chatml',
      system: 'S',
      messages: [me('Tell a story.')],
      prefill: 'Once upon a',
      sampler,
      maxContext: 8192,
    });
    expect(r.prompt.endsWith('<|im_start|>assistant\nOnce upon a')).toBe(true);
  });

  it('folds the instruction into the first user turn for Gemma', () => {
    const r = buildChatRequest({
      format: 'gemma',
      system: 'Be brief.',
      messages: [me('Hi')],
      sampler,
      maxContext: 8192,
    });
    expect(r.prompt).toBe(
      '<start_of_turn>user\nBe brief.\n\nHi<end_of_turn>\n<start_of_turn>model\n',
    );
  });

  it('drops the oldest messages first when the chat is longer than the model can read', () => {
    const messages: Segment[] = [];
    for (let i = 0; i < 60; i++) {
      messages.push(me(`question ${i} ` + 'x'.repeat(600)), ai(`answer ${i} ` + 'y'.repeat(600)));
    }
    messages.push(me('the latest question'));
    const r = buildChatRequest({
      format: 'chatml',
      system: 'S',
      messages,
      sampler,
      maxContext: 4096,
    });
    expect(estimateTokens(r.prompt) + sampler.maxLength).toBeLessThanOrEqual(4096);
    expect(r.prompt).toContain('the latest question');
    expect(r.prompt).not.toContain('question 0 ');
    // after trimming the conversation still starts with a user turn
    expect(r.prompt).toMatch(/^<\|im_start\|>system\nS<\|im_end\|>\n<\|im_start\|>user\n/);
  });

  it('shortens a single message that is longer than the whole window', () => {
    const r = buildChatRequest({
      format: 'llama3',
      system: 'S',
      messages: [me('word '.repeat(30000))],
      sampler,
      maxContext: 4096,
    });
    expect(estimateTokens(r.prompt) + sampler.maxLength).toBeLessThanOrEqual(4096);
  });

  it('joins manuscript paragraphs and skips empty ones', () => {
    expect(manuscriptText([me(' a '), ai(''), ai('b')])).toBe('a\n\nb');
  });
});

describe('systemWithVoice', () => {
  it('adds the user’s own writing to the instruction', () => {
    const out = systemWithVoice('Rewrite it.', '  I walk to work most days.  ');
    expect(out.startsWith('Rewrite it.')).toBe(true);
    expect(out).toContain('I walk to work most days.');
    expect(out).toContain('Never copy its sentences.');
  });
  it('leaves the instruction alone when there is no sample', () => {
    expect(systemWithVoice('Rewrite it.', '   ')).toBe('Rewrite it.');
  });
});
