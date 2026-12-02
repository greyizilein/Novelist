import { describe, expect, it } from 'vitest';
import { buildContinuePrompt, buildInstructPrompt, FORMATS } from '../../src/lib/formats';
import { detectProfile } from '../../src/lib/profiles';

const turns = [{ role: 'user' as const, text: 'Rewrite this.' }];

describe('chat formats', () => {
  it('Llama 3 opens the assistant turn and does not write a start token', () => {
    const p = buildInstructPrompt('llama3', 'Be brief.', turns);
    expect(p).toBe(
      '<|start_header_id|>system<|end_header_id|>\n\nBe brief.<|eot_id|>' +
        '<|start_header_id|>user<|end_header_id|>\n\nRewrite this.<|eot_id|>' +
        '<|start_header_id|>assistant<|end_header_id|>\n\n',
    );
    expect(p).not.toContain('<|begin_of_text|>');
  });
  it('Gemma folds the instruction into the first user turn', () => {
    expect(buildInstructPrompt('gemma', 'Be brief.', turns)).toBe(
      '<start_of_turn>user\nBe brief.\n\nRewrite this.<end_of_turn>\n<start_of_turn>model\n',
    );
  });
  it('ChatML uses im_start and im_end', () => {
    expect(buildInstructPrompt('chatml', 'Be brief.', turns)).toBe(
      '<|im_start|>system\nBe brief.<|im_end|>\n<|im_start|>user\nRewrite this.<|im_end|>\n<|im_start|>assistant\n',
    );
  });
  it('each format names its stop text', () => {
    expect(FORMATS.llama3.stop).toEqual(['<|eot_id|>']);
    expect(FORMATS.gemma.stop).toEqual(['<end_of_turn>']);
    expect(FORMATS.chatml.stop).toEqual(['<|im_end|>']);
  });
  it('keeps earlier turns in order', () => {
    const p = buildInstructPrompt('chatml', '', [
      { role: 'user', text: 'one' },
      { role: 'assistant', text: 'two' },
      { role: 'user', text: 'three' },
    ]);
    expect(p.indexOf('one')).toBeLessThan(p.indexOf('two'));
    expect(p.indexOf('two')).toBeLessThan(p.indexOf('three'));
  });
  it('continue prompt puts the instruction before the manuscript', () => {
    expect(buildContinuePrompt('Write well.', 'Once.', 'a storm arrives')).toBe(
      '[Write well.\nNext: a storm arrives]\n\nOnce.',
    );
    expect(buildContinuePrompt('', 'Once.')).toBe('Once.');
  });
});

describe('detectProfile', () => {
  it.each([
    ['Llama-3-Lumimaid-8B-v0.1.q4_k_m', 'llama3', 'Lumimaid 8B'],
    ['L3-8B-Stheno-v3.2-IQ4_XS-imat', 'llama3', 'Stheno 8B'],
    ['gemma-3-4b-it-abliterated-q4_k_m', 'gemma', 'Gemma 3 4B'],
    ['dolphin-2.9.4-llama3.1-8b-IQ2_M', 'chatml', 'Dolphin 8B'],
  ])('recognises %s', (model, format, name) => {
    expect(detectProfile(model)).toEqual({ name, format, known: true });
  });
  it('flags an unknown model for the user to confirm', () => {
    const p = detectProfile('mystery-model-7b.Q4_K_M');
    expect(p.known).toBe(false);
    expect(p.format).toBe('chatml');
  });
});
