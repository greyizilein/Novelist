/** Chat formats the supported models were trained on. */
export type FormatId = 'llama3' | 'gemma' | 'chatml';

export interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

export interface Format {
  id: FormatId;
  label: string;
  /** Text that ends a reply; sent to the server as a stop sequence. */
  stop: string[];
}

export const FORMATS: Record<FormatId, Format> = {
  llama3: { id: 'llama3', label: 'Llama 3', stop: ['<|eot_id|>'] },
  gemma: { id: 'gemma', label: 'Gemma', stop: ['<end_of_turn>'] },
  chatml: { id: 'chatml', label: 'ChatML', stop: ['<|im_end|>'] },
};

/**
 * Builds the prompt for an instruction style request. It ends by opening the assistant's turn so
 * the model writes the reply. KoboldCpp adds the start-of-text token itself, so none is written
 * here (writing it too would double it).
 */
export function buildInstructPrompt(format: FormatId, system: string, turns: Turn[]): string {
  switch (format) {
    case 'llama3': {
      let out = '';
      if (system) out += `<|start_header_id|>system<|end_header_id|>\n\n${system}<|eot_id|>`;
      for (const t of turns) {
        out += `<|start_header_id|>${t.role}<|end_header_id|>\n\n${t.text}<|eot_id|>`;
      }
      return out + '<|start_header_id|>assistant<|end_header_id|>\n\n';
    }
    case 'gemma': {
      // Gemma has no system role, so the instruction goes at the top of the first user turn.
      let out = '';
      turns.forEach((t, i) => {
        const role = t.role === 'user' ? 'user' : 'model';
        const text = i === 0 && t.role === 'user' && system ? `${system}\n\n${t.text}` : t.text;
        out += `<start_of_turn>${role}\n${text}<end_of_turn>\n`;
      });
      return out + '<start_of_turn>model\n';
    }
    case 'chatml': {
      let out = '';
      if (system) out += `<|im_start|>system\n${system}<|im_end|>\n`;
      for (const t of turns) out += `<|im_start|>${t.role}\n${t.text}<|im_end|>\n`;
      return out + '<|im_start|>assistant\n';
    }
  }
}

/** Builds a plain "carry on from here" prompt: the instruction as a note, then the manuscript. */
export function buildContinuePrompt(system: string, manuscript: string, direction = ''): string {
  const note = [system, direction && `Next: ${direction}`].filter(Boolean).join('\n');
  return note ? `[${note}]\n\n${manuscript}` : manuscript;
}
