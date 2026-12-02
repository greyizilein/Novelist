import { buildContinuePrompt, buildInstructPrompt, FORMATS, type FormatId } from './formats';
import type { Prompt, PromptMode, Segment } from './db';
import type { GenerateRequest } from './kobold';
import type { Sampler } from './profiles';

/** Built-in prompts without a saved mode: the Humaniser rewrites, everything else continues. */
export function promptMode(p: Pick<Prompt, 'id' | 'mode'>): PromptMode {
  return p.mode ?? (p.id === 'humaniser' ? 'instruct' : 'continue');
}

/** A cautious guess: three characters per token, so a prompt is never longer than the model's window. */
export const estimateTokens = (text: string): number => Math.ceil(text.length / 3);

/** Keeps the end of the text (the most recent writing) so that it fits the token budget. */
export function trimToBudget(text: string, tokens: number): string {
  const maxChars = Math.max(0, Math.floor(tokens * 3));
  if (text.length <= maxChars) return text;
  const tail = text.slice(text.length - maxChars);
  const space = tail.search(/\s/);
  return space >= 0 && space < 200 ? tail.slice(space + 1) : tail;
}

export function manuscriptText(segments: Segment[]): string {
  return segments
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join('\n\n');
}

export interface BuildInput {
  mode: PromptMode;
  format: FormatId;
  system: string;
  segments: Segment[];
  /** continue: what should happen next (optional). instruct: the text to rewrite. */
  direction: string;
  sampler: Sampler;
  maxContext: number;
}

const RESERVE = 96; // room for format tokens and the notes around the text

export function buildRequest(input: BuildInput): GenerateRequest {
  const { mode, format, system, segments, direction, sampler, maxContext } = input;
  const room = Math.max(256, maxContext - sampler.maxLength - RESERVE);
  const fixed = estimateTokens(system) + estimateTokens(direction.trim());
  let prompt: string;
  if (mode === 'instruct') {
    const text = trimToBudget(direction.trim(), room - estimateTokens(system));
    prompt = buildInstructPrompt(format, system, [{ role: 'user', text }]);
  } else {
    const body = trimToBudget(manuscriptText(segments), room - fixed);
    prompt = buildContinuePrompt(system, body, direction.trim());
  }
  return {
    prompt,
    maxLength: sampler.maxLength,
    maxContext,
    temperature: sampler.temperature,
    minP: sampler.minP,
    dryMultiplier: sampler.dryMultiplier,
    repPen: sampler.repPen,
    stop: FORMATS[format].stop,
  };
}
