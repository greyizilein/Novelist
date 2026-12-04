import { buildInstructPrompt, FORMATS, type FormatId, type Turn } from './formats';
import type { Segment } from './db';
import type { GenerateRequest } from './kobold';
import type { Sampler } from './profiles';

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

/** Adds the user's own writing to an instruction, so the model copies their voice instead of its own. */
export function systemWithVoice(system: string, sample: string): string {
  const text = sample.trim();
  if (!text) return system;
  return `${system}

Here is a sample of the user's own writing. Match its rhythm, word choices, punctuation and habits as closely as you can. Never copy its sentences.
"""
${text}
"""`;
}

export interface ChatInput {
  format: FormatId;
  /** The instruction for the model (the chosen prompt). */
  system: string;
  /** The conversation so far, ending with what the user just said. */
  messages: Segment[];
  /** Text the model has already written for its next reply. Used to carry on a reply that was cut off. */
  prefill?: string;
  sampler: Sampler;
  maxContext: number;
}

const RESERVE = 96; // room for the format's special words

/**
 * Builds the request for one reply, in the model's own chat format. When the conversation is longer than
 * the model can read, the oldest messages are dropped first. The instruction and the latest message stay.
 */
export function buildChatRequest(input: ChatInput): GenerateRequest {
  const { format, system, messages, prefill = '', sampler, maxContext } = input;
  const room = Math.max(
    256,
    maxContext - sampler.maxLength - RESERVE - estimateTokens(system) - estimateTokens(prefill),
  );

  const turns: Turn[] = messages.map((m) => ({
    role: m.who === 'me' ? 'user' : 'assistant',
    text: m.text,
  }));
  let kept: Turn[] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const turn = turns[i]!;
    const cost = estimateTokens(turn.text) + 8;
    if (kept.length > 0 && used + cost > room) break;
    kept.unshift(cost > room ? { ...turn, text: trimToBudget(turn.text, room - 8) } : turn);
    used += cost;
  }
  while (kept.length > 1 && kept[0]!.role !== 'user') kept = kept.slice(1);

  return {
    prompt: buildInstructPrompt(format, system, kept) + prefill,
    maxLength: sampler.maxLength,
    maxContext,
    temperature: sampler.temperature,
    minP: sampler.minP,
    dryMultiplier: sampler.dryMultiplier,
    repPen: sampler.repPen,
    stop: FORMATS[format].stop,
  };
}
