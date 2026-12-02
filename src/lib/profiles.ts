import type { FormatId } from './formats';

export interface Sampler {
  temperature: number;
  minP: number;
  dryMultiplier: number;
  repPen: number;
  maxLength: number;
}

export type PresetId = 'tight' | 'balanced' | 'creative';

export const PRESETS: Record<PresetId, Sampler> = {
  tight: { temperature: 0.7, minP: 0.08, dryMultiplier: 0.5, repPen: 1.05, maxLength: 300 },
  balanced: { temperature: 0.9, minP: 0.06, dryMultiplier: 0.8, repPen: 1.05, maxLength: 300 },
  creative: { temperature: 1.1, minP: 0.05, dryMultiplier: 0.8, repPen: 1.03, maxLength: 400 },
};

export interface ModelProfile {
  /** Display name, for example "Lumimaid 8B". */
  name: string;
  format: FormatId;
  /** True when the model was recognised; false means the user should confirm the format. */
  known: boolean;
}

const KNOWN: { match: RegExp; name: string; format: FormatId }[] = [
  { match: /lumimaid/i, name: 'Lumimaid 8B', format: 'llama3' },
  { match: /stheno/i, name: 'Stheno 8B', format: 'llama3' },
  { match: /gemma/i, name: 'Gemma 3 4B', format: 'gemma' },
  { match: /dolphin/i, name: 'Dolphin 8B', format: 'chatml' },
];

/** Picks the chat format and a short name from the model name KoboldCpp reports. */
export function detectProfile(model: string): ModelProfile {
  const hit = KNOWN.find((k) => k.match.test(model));
  if (hit) return { name: hit.name, format: hit.format, known: true };
  return {
    name: model.replace(/[-_.]?(q\d.*|iq\d.*)$/i, '') || model,
    format: 'chatml',
    known: false,
  };
}
